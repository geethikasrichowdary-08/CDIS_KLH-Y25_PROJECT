const express = require('express');
const { query, get, run } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const emitUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// Checklists
router.get('/checklists', authenticate, async (req, res) => {
  try {
    let sql = `
      SELECT mc.*, s.station_name, s.area
      FROM maintenance_checklists mc
      JOIN stations s ON mc.station_id = s.station_id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      sql += ' AND mc.station_id = ?';
      params.push(user.assigned_station_id || '');
    }

    sql += ' ORDER BY mc.completed_at DESC';

    const checklists = await query(sql, params);
    const parsed = checklists.map(c => {
      try { c.items = JSON.parse(c.items_json); } catch(e) { c.items = []; }
      return c;
    });

    res.json({ checklists: parsed });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch checklists.' });
  }
});

// Submit Checklist
router.post('/checklists', authenticate, requireRole('service_person', 'admin'), async (req, res) => {
  try {
    const { station_id, checklist_type, items, overall_result, technician_notes, photo_url } = req.body;
    if (!station_id || !items) {
      return res.status(400).json({ error: 'Station ID and items are required.' });
    }

    const checkId = 'MNT-' + Date.now().toString(36).toUpperCase();
    const itemsJson = typeof items === 'string' ? items : JSON.stringify(items);

    await run(`
      INSERT INTO maintenance_checklists (
        id, station_id, technician_id, technician_name, checklist_type,
        items_json, overall_result, technician_notes, photo_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      checkId, station_id, req.user.id, req.user.name,
      checklist_type || 'Weekly', itemsJson, overall_result || 'Pass',
      technician_notes || '', photo_url || null
    ]);

    await logAudit({
      req,
      action: 'MAINTENANCE_CHECKLIST_SUBMIT',
      affectedType: 'maintenance_checklist',
      affectedId: checkId,
      newValue: { station_id, overall_result }
    });

    emitUpdate(req, 'maintenance_submitted', { checklist_id: checkId, station_id });

    res.status(201).json({ message: 'Preventive maintenance checklist recorded successfully.', checklist_id: checkId });
  } catch (err) {
    console.error('Checklist error:', err);
    res.status(500).json({ error: 'Failed to record checklist.' });
  }
});

// Spare Parts Requests List
router.get('/spare-parts', authenticate, async (req, res) => {
  try {
    let sql = `
      SELECT sp.*, s.station_name, s.area, u.name as requested_by_name
      FROM spare_parts_requests sp
      JOIN stations s ON sp.station_id = s.station_id
      JOIN users u ON sp.requested_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      sql += ' AND sp.station_id = ?';
      params.push(user.assigned_station_id || '');
    }

    sql += ' ORDER BY sp.created_at DESC';

    const requests = await query(sql, params);
    res.json({ requests });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch spare parts requests.' });
  }
});

// Submit Spare Parts Request
router.post('/spare-parts', authenticate, requireRole('service_person', 'admin'), async (req, res) => {
  try {
    const { station_id, item_name, quantity, urgency, notes } = req.body;
    if (!station_id || !item_name) {
      return res.status(400).json({ error: 'Station ID and item name are required.' });
    }

    const sprId = 'SPR-' + Date.now().toString(36).toUpperCase();

    await run(`
      INSERT INTO spare_parts_requests (id, station_id, requested_by, item_name, quantity, urgency, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')
    `, [
      sprId, station_id, req.user.id, item_name,
      parseInt(quantity) || 1, urgency || 'Medium', notes || ''
    ]);

    // Notify Admin
    const notifId = 'NOTIF-SPR-' + Date.now().toString(36);
    await run(`
      INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
      VALUES (?, NULL, 'admin', 'Spare Part Requisition', ?, 'promo', '/admin/maintenance')
    `, [
      notifId,
      `New request for ${quantity || 1}x ${item_name} (${urgency} urgency) submitted by ${req.user.name}.`
    ]);

    await logAudit({
      req,
      action: 'SPARE_PART_REQUEST',
      affectedType: 'spare_parts_request',
      affectedId: sprId,
      newValue: { station_id, item_name, quantity, urgency }
    });

    emitUpdate(req, 'spare_part_requested', { request_id: sprId, item_name });

    res.status(201).json({ message: 'Spare part request submitted for Admin review.', request_id: sprId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit spare part request.' });
  }
});

// Admin Approve / Reject / Complete Spare Part
router.put('/spare-parts/:id/status', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const request = await get('SELECT * FROM spare_parts_requests WHERE id = ?', [req.params.id]);
    if (!request) return res.status(404).json({ error: 'Request not found.' });

    await run(`
      UPDATE spare_parts_requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `, [status, req.params.id]);

    // Notify the technician
    const notifId = 'NOTIF-SPRA-' + Date.now().toString(36);
    await run(`
      INSERT INTO notifications (id, user_id, role_target, title, message, type, action_url)
      VALUES (?, ?, 'service_person', 'Spare Part Status Updated', ?, 'info', '/service/spare-parts')
    `, [
      notifId, request.requested_by,
      `Your request for ${request.item_name} has been updated to "${status}".`
    ]);

    await logAudit({
      req,
      action: 'SPARE_PART_STATUS_UPDATE',
      affectedType: 'spare_parts_request',
      affectedId: req.params.id,
      oldValue: request.status,
      newValue: status
    });

    emitUpdate(req, 'spare_part_updated', { request_id: req.params.id, status });

    res.json({ message: `Spare part request status updated to ${status}.` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update spare part request.' });
  }
});

module.exports = router;
