const express = require('express');
const { query, get, run } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const emitUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// List Faults (Admin: all, Service Person: assigned station only)
router.get('/', authenticate, async (req, res) => {
  try {
    let sql = `
      SELECT f.*,
             s.station_name, s.area, s.district_or_city,
             cp.port_number, cp.connector_type,
             u.name as assigned_technician_name, u.mobile as technician_mobile
      FROM faults f
      JOIN stations s ON f.station_id = s.station_id
      JOIN charging_ports cp ON f.port_id = cp.id
      LEFT JOIN users u ON f.assigned_to = u.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      // A technician must see faults at their assigned station AND any fault
      // the admin explicitly assigned to them (even at another station).
      sql += ' AND (f.station_id = ? OR f.assigned_to = ?)';
      params.push(user.assigned_station_id || '', req.user.id);
    }

    sql += ' ORDER BY f.status = "Overdue" DESC, f.status = "Open" DESC, f.reported_at DESC';

    const faults = await query(sql, params);

    // Calculate real-time SLA countdown remaining
    const now = new Date();
    const enriched = faults.map(f => {
      let isOverdue = false;
      let remainingMinutes = 0;
      if (f.sla_deadline) {
        const deadline = new Date(f.sla_deadline);
        const diffMs = deadline.getTime() - now.getTime();
        remainingMinutes = Math.round(diffMs / (1000 * 60));
        if (remainingMinutes < 0 && f.status !== 'Repaired') {
          isOverdue = true;
        }
      }
      return {
        ...f,
        is_overdue: isOverdue || f.status === 'Overdue',
        remaining_minutes: remainingMinutes
      };
    });

    res.json({ faults: enriched });
  } catch (err) {
    console.error('Fetch faults error:', err);
    res.status(500).json({ error: 'Failed to fetch faults.' });
  }
});

// Report & Dispatch Fault
router.post('/', authenticate, requireRole('admin', 'service_person'), async (req, res) => {
  try {
    const { station_id, port_id, fault_type, description, severity, sla_hours, assigned_to } = req.body;
    if (!station_id || !port_id || !fault_type) {
      return res.status(400).json({ error: 'Station, port, and fault type are required.' });
    }

    const faultId = 'FLT-' + Date.now().toString(36).toUpperCase();
    const slaTargetHours = parseFloat(sla_hours) || 4.0;
    const slaDeadline = new Date(Date.now() + slaTargetHours * 60 * 60 * 1000).toISOString();

    // Default assigned_to if station has an assigned service person
    let assignedTechnician = assigned_to;
    if (!assignedTechnician) {
      const station = await get('SELECT assigned_service_person_id FROM stations WHERE station_id = ?', [station_id]);
      if (station && station.assigned_service_person_id) {
        assignedTechnician = station.assigned_service_person_id;
      }
    }

    await run(`
      INSERT INTO faults (
        id, station_id, port_id, reported_by, assigned_to, fault_type,
        description, severity, sla_hours, sla_deadline, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open')
    `, [
      faultId, station_id, port_id, req.user.id, assignedTechnician,
      fault_type, description || '', severity || 'High', slaTargetHours, slaDeadline
    ]);

    // Mark the charging port as Faulty
    await run(`UPDATE charging_ports SET status = 'Faulty' WHERE id = ?`, [port_id]);

    // Create Notification for assigned technician AND station head broadcast
    const notifId = 'NOTIF-FLT-' + Date.now().toString(36);
    await run(`
      INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
      VALUES (?, ?, 'service_person', 'Emergency Fault Dispatched (SLA: ${slaTargetHours}h)', ?, 'fault', '/service/faults')
    `, [
      notifId, assignedTechnician || null,
      `New ${severity || 'High'} severity fault (${fault_type}) on port ${port_id} at ${station_id}. SLA timer started.`
    ]);

    await logAudit({
      req,
      action: 'FAULT_DISPATCH',
      affectedType: 'fault',
      affectedId: faultId,
      newValue: { station_id, port_id, fault_type, severity, slaTargetHours, assignedTechnician }
    });

    emitUpdate(req, 'fault_dispatched', { fault_id: faultId, station_id, port_id, severity });
    emitUpdate(req, 'port_status_changed', { station_id, port_id, status: 'Faulty' });
    emitUpdate(req, 'station_availability_updated', { station_id });

    res.status(201).json({ message: 'Fault dispatched successfully with SLA timer active.', fault_id: faultId });
  } catch (err) {
    console.error('Dispatch fault error:', err);
    res.status(500).json({ error: 'Failed to dispatch fault.' });
  }
});

// Service person accepts a dispatched repair request
router.put('/:id/accept', authenticate, requireRole('service_person', 'admin'), async (req, res) => {
  try {
    const fault = await get('SELECT * FROM faults WHERE id = ?', [req.params.id]);
    if (!fault) return res.status(404).json({ error: 'Fault record not found.' });
    if (fault.status === 'Repaired') {
      return res.status(400).json({ error: 'This fault is already repaired.' });
    }

    if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      if (user.assigned_station_id !== fault.station_id && fault.assigned_to !== req.user.id) {
        return res.status(403).json({ error: 'You are not assigned to this fault.' });
      }
    }

    await run(`
      UPDATE faults SET status = 'In Progress', assigned_to = COALESCE(assigned_to, ?)
      WHERE id = ? AND status != 'Repaired'
    `, [req.user.id, req.params.id]);

    const notifId = 'NOTIF-ACK-' + Date.now().toString(36);
    await run(`
      INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
      VALUES (?, NULL, 'admin', 'Repair Request Accepted', ?, 'fault', '/admin/faults')
    `, [
      notifId,
      `${req.user.name} accepted fault ${fault.id} (${fault.fault_type}) at ${fault.station_id}. Repair work has started.`
    ]);

    await logAudit({
      req,
      action: 'FAULT_ACCEPTED',
      affectedType: 'fault',
      affectedId: fault.id,
      oldValue: fault.status,
      newValue: 'In Progress'
    });

    emitUpdate(req, 'fault_accepted', { fault_id: fault.id, station_id: fault.station_id, by: req.user.name });
    emitUpdate(req, 'fault_repaired', { fault_id: fault.id, station_id: fault.station_id });

    res.json({ message: 'Repair request accepted. Admin has been notified that work is in progress.' });
  } catch (err) {
    console.error('Accept fault error:', err);
    res.status(500).json({ error: 'Failed to accept repair request.' });
  }
});

// Repair Fault Workflow (Service Person / Station Head)
router.put('/:id/repair', authenticate, requireRole('service_person', 'admin'), async (req, res) => {
  try {
    const { root_cause, technician_notes, repair_proof_url } = req.body;
    const fault = await get('SELECT * FROM faults WHERE id = ?', [req.params.id]);
    if (!fault) return res.status(404).json({ error: 'Fault record not found.' });

    if (!root_cause) {
      return res.status(400).json({ error: 'Root cause selection is required to mark fault as repaired.' });
    }

    if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      if (user.assigned_station_id !== fault.station_id && fault.assigned_to !== req.user.id) {
        return res.status(403).json({ error: 'You are not assigned to this fault.' });
      }
    }

    await run(`
      UPDATE faults SET
        status = 'Repaired',
        root_cause = ?,
        technician_notes = ?,
        repair_proof_url = ?,
        repaired_at = CURRENT_TIMESTAMP,
        assigned_to = COALESCE(assigned_to, ?)
      WHERE id = ?
    `, [root_cause, technician_notes || 'All diagnostics verified and operational.', repair_proof_url || null, req.user.id, req.params.id]);

    // Re-enable port to Available for booking
    await run(`
      UPDATE charging_ports SET status = 'Available', current_booking_id = NULL
      WHERE id = ?
    `, [fault.port_id]);

    // Notify the reporting admin and the whole admin control room of the repair
    const notifId = 'NOTIF-REP-' + Date.now().toString(36);
    await run(`
      INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
      VALUES (?, ?, 'admin', 'Fault Repaired & Port Online', ?, 'sla', '/admin/faults')
    `, [
      notifId, fault.reported_by || null,
      `${fault.id} (${fault.fault_type}) on port ${fault.port_id} marked Repaired by ${req.user.name}. Root cause: ${root_cause}. Port is back online and available for bookings.`
    ]);

    await logAudit({
      req,
      action: 'FAULT_REPAIRED',
      affectedType: 'fault',
      affectedId: fault.id,
      oldValue: fault.status,
      newValue: { status: 'Repaired', root_cause, technician_notes }
    });

    emitUpdate(req, 'fault_repaired', { fault_id: fault.id, station_id: fault.station_id, port_id: fault.port_id, repaired_by: req.user.name });
    emitUpdate(req, 'station_availability_updated', { station_id: fault.station_id });
    emitUpdate(req, 'port_status_changed', { station_id: fault.station_id, port_id: fault.port_id, status: 'Available' });

    res.json({ message: 'Fault marked as repaired! Port is now online and available for customer bookings.' });
  } catch (err) {
    console.error('Repair fault error:', err);
    res.status(500).json({ error: 'Failed to mark fault as repaired.' });
  }
});

// Admin escalate overdue fault
router.put('/:id/escalate', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const fault = await get('SELECT * FROM faults WHERE id = ?', [req.params.id]);
    if (!fault) return res.status(404).json({ error: 'Fault not found.' });

    await run(`UPDATE faults SET status = 'Overdue', severity = 'Critical' WHERE id = ?`, [req.params.id]);

    await logAudit({
      req,
      action: 'FAULT_ESCALATE',
      affectedType: 'fault',
      affectedId: fault.id,
      oldValue: fault.status,
      newValue: 'Overdue / Critical Escalation'
    });

    emitUpdate(req, 'fault_escalated', { fault_id: fault.id, station_id: fault.station_id });

    res.json({ message: 'Fault escalated to Critical status.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to escalate fault.' });
  }
});

// Safety Alerts endpoints
router.get('/safety-alerts', authenticate, async (req, res) => {
  try {
    let sql = `
      SELECT sa.*, s.station_name, s.area, cp.port_number, u.name as assigned_person_name
      FROM safety_alerts sa
      JOIN stations s ON sa.station_id = s.station_id
      LEFT JOIN charging_ports cp ON sa.port_id = cp.id
      LEFT JOIN users u ON sa.assigned_to = u.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      sql += ' AND sa.station_id = ?';
      params.push(user.assigned_station_id || '');
    }

    sql += ' ORDER BY sa.severity = "Critical" DESC, sa.created_at DESC';

    const alerts = await query(sql, params);
    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch safety alerts.' });
  }
});

// Create Safety Alert
router.post('/safety-alerts', authenticate, async (req, res) => {
  try {
    const { station_id, port_id, alert_type, severity, description, recommended_action } = req.body;
    if (!station_id || !alert_type || !severity) {
      return res.status(400).json({ error: 'Station, alert type, and severity are required.' });
    }

    const alertId = 'SFT-' + Date.now().toString(36).toUpperCase();
    const station = await get('SELECT assigned_service_person_id FROM stations WHERE station_id = ?', [station_id]);

    await run(`
      INSERT INTO safety_alerts (id, station_id, port_id, alert_type, severity, description, assigned_to, status, recommended_action)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'New', ?)
    `, [
      alertId, station_id, port_id || null, alert_type, severity,
      description || '', station ? station.assigned_service_person_id : null,
      recommended_action || 'Inspect physical hardware and verify safety telemetry.'
    ]);

    await logAudit({
      req,
      action: 'SAFETY_ALERT_TRIGGERED',
      affectedType: 'safety_alert',
      affectedId: alertId,
      newValue: { station_id, port_id, alert_type, severity }
    });

    emitUpdate(req, 'safety_alert_created', { alert_id: alertId, station_id, alert_type, severity });

    res.status(201).json({ message: 'Safety alert registered and dispatched.', alert_id: alertId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register safety alert.' });
  }
});

// Update Safety Alert Status (e.g. Acknowledge, Resolve)
router.put('/safety-alerts/:id/status', authenticate, async (req, res) => {
  try {
    const { status } = req.body;
    await run(`
      UPDATE safety_alerts SET status = ?, resolved_at = ? WHERE id = ?
    `, [status, status === 'Resolved' ? new Date().toISOString() : null, req.params.id]);

    await logAudit({
      req,
      action: 'SAFETY_ALERT_STATUS_UPDATE',
      affectedType: 'safety_alert',
      affectedId: req.params.id,
      newValue: status
    });

    emitUpdate(req, 'safety_alert_updated', { alert_id: req.params.id, status });

    res.json({ message: `Safety alert updated to ${status}.` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update safety alert.' });
  }
});

module.exports = router;
