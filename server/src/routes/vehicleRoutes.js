const express = require('express');
const { query, get, run } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// List user's vehicles
router.get('/', authenticate, async (req, res) => {
  try {
    const vehicles = await query(`
      SELECT * FROM vehicles WHERE user_id = ? ORDER BY is_default DESC, created_at DESC
    `, [req.user.id]);
    res.json({ vehicles });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch vehicles.' });
  }
});

// Add EV vehicle
router.post('/', authenticate, async (req, res) => {
  try {
    const { vehicle_name, vehicle_type, battery_capacity_kwh, max_range_km, connector_type, registration_no, is_default } = req.body;
    if (!vehicle_name || !vehicle_type || !battery_capacity_kwh || !max_range_km || !connector_type) {
      return res.status(400).json({ error: 'Please provide all vehicle specifications.' });
    }

    const vehId = 'veh-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 4);

    if (is_default) {
      await run('UPDATE vehicles SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }

    // If it's the user's first vehicle, make it default
    const count = await get('SELECT COUNT(*) as cnt FROM vehicles WHERE user_id = ?', [req.user.id]);
    const defaultFlag = (is_default || count.cnt === 0) ? 1 : 0;

    await run(`
      INSERT INTO vehicles (id, user_id, vehicle_name, vehicle_type, battery_capacity_kwh, max_range_km, connector_type, registration_no, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      vehId, req.user.id, vehicle_name, vehicle_type,
      parseFloat(battery_capacity_kwh), parseFloat(max_range_km),
      connector_type, registration_no || '', defaultFlag
    ]);

    const created = await get('SELECT * FROM vehicles WHERE id = ?', [vehId]);
    res.status(201).json({ message: 'Vehicle added successfully', vehicle: created });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add vehicle.' });
  }
});

// Update vehicle
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { vehicle_name, vehicle_type, battery_capacity_kwh, max_range_km, connector_type, registration_no, is_default } = req.body;
    const vehicle = await get('SELECT * FROM vehicles WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found.' });

    if (is_default) {
      await run('UPDATE vehicles SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }

    await run(`
      UPDATE vehicles SET
        vehicle_name = COALESCE(?, vehicle_name),
        vehicle_type = COALESCE(?, vehicle_type),
        battery_capacity_kwh = COALESCE(?, battery_capacity_kwh),
        max_range_km = COALESCE(?, max_range_km),
        connector_type = COALESCE(?, connector_type),
        registration_no = COALESCE(?, registration_no),
        is_default = COALESCE(?, is_default)
      WHERE id = ? AND user_id = ?
    `, [
      vehicle_name, vehicle_type,
      battery_capacity_kwh ? parseFloat(battery_capacity_kwh) : null,
      max_range_km ? parseFloat(max_range_km) : null,
      connector_type, registration_no, is_default !== undefined ? (is_default ? 1 : 0) : null,
      req.params.id, req.user.id
    ]);

    const updated = await get('SELECT * FROM vehicles WHERE id = ?', [req.params.id]);
    res.json({ message: 'Vehicle updated successfully', vehicle: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update vehicle.' });
  }
});

// Delete vehicle
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const vehicle = await get('SELECT * FROM vehicles WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found.' });

    await run('DELETE FROM vehicles WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete vehicle.' });
  }
});

// Set active default vehicle
router.post('/:id/default', authenticate, async (req, res) => {
  try {
    await run('UPDATE vehicles SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    await run('UPDATE vehicles SET is_default = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    const active = await get('SELECT * FROM vehicles WHERE id = ?', [req.params.id]);
    res.json({ message: 'Default vehicle updated', vehicle: active });
  } catch (err) {
    res.status(500).json({ error: 'Failed to set default vehicle.' });
  }
});

module.exports = router;
