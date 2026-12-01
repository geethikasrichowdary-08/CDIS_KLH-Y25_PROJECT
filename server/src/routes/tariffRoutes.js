const express = require('express');
const { query, get, run } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

const emitUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// Global Tariff Board (Public or Authenticated)
router.get('/', async (req, res) => {
  try {
    const tariffs = await query(`
      SELECT station_id, station_name, area, district_or_city, operator,
             tariff_inr_per_kwh as base_rate,
             ccs2_rate, type2_rate, leccs_rate, bharat_rate,
             peak_rate, off_peak_rate, off_peak_start, off_peak_end,
             idle_fee_per_min, updated_at
      FROM stations
      ORDER BY district_or_city ASC, area ASC
    `);

    res.json({
      schedule: {
        off_peak_hours: '11:00 PM to 06:00 AM (25-30% Discount)',
        peak_hours: '06:00 PM to 10:00 PM (Surge Demand Hours)',
        standard_hours: '06:00 AM to 06:00 PM',
        idle_grace_period_mins: 15
      },
      tariffs
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tariff schedule.' });
  }
});

// Admin update single station tariff
router.put('/:stationId', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { stationId } = req.params;
    const {
      base_rate, ccs2_rate, type2_rate, leccs_rate, bharat_rate,
      peak_rate, off_peak_rate, idle_fee_per_min
    } = req.body;

    const oldStation = await get('SELECT * FROM stations WHERE station_id = ?', [stationId]);
    if (!oldStation) return res.status(404).json({ error: 'Station not found.' });

    await run(`
      UPDATE stations SET
        tariff_inr_per_kwh = COALESCE(?, tariff_inr_per_kwh),
        ccs2_rate = COALESCE(?, ccs2_rate),
        type2_rate = COALESCE(?, type2_rate),
        leccs_rate = COALESCE(?, leccs_rate),
        bharat_rate = COALESCE(?, bharat_rate),
        peak_rate = COALESCE(?, peak_rate),
        off_peak_rate = COALESCE(?, off_peak_rate),
        idle_fee_per_min = COALESCE(?, idle_fee_per_min),
        updated_at = CURRENT_TIMESTAMP
      WHERE station_id = ?
    `, [
      base_rate, ccs2_rate, type2_rate, leccs_rate, bharat_rate,
      peak_rate, off_peak_rate, idle_fee_per_min,
      stationId
    ]);

    await logAudit({
      req,
      action: 'TARIFF_UPDATE',
      affectedType: 'station_tariff',
      affectedId: stationId,
      oldValue: {
        base: oldStation.tariff_inr_per_kwh,
        ccs2: oldStation.ccs2_rate,
        type2: oldStation.type2_rate
      },
      newValue: req.body
    });

    emitUpdate(req, 'tariff_updated', { station_id: stationId, updated: req.body });

    res.json({ message: 'Tariff updated successfully and synchronized across portal.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update tariff.' });
  }
});

// Admin Bulk Tariff Update / Percentage adjustments
router.post('/bulk', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { percentage_change, district_or_city, operator, connector_type } = req.body;
    if (percentage_change === undefined) {
      return res.status(400).json({ error: 'Percentage change is required.' });
    }

    const pct = parseFloat(percentage_change);
    const multiplier = 1 + (pct / 100);

    let sql = 'UPDATE stations SET ';
    const params = [];

    if (connector_type === 'CCS-II DC') {
      sql += 'ccs2_rate = ROUND(ccs2_rate * ?, 2), ';
      params.push(multiplier);
    } else if (connector_type === 'Type-2 AC') {
      sql += 'type2_rate = ROUND(type2_rate * ?, 2), ';
      params.push(multiplier);
    } else {
      sql += `
        tariff_inr_per_kwh = ROUND(tariff_inr_per_kwh * ?, 2),
        ccs2_rate = ROUND(ccs2_rate * ?, 2),
        type2_rate = ROUND(type2_rate * ?, 2),
        leccs_rate = ROUND(leccs_rate * ?, 2),
        bharat_rate = ROUND(bharat_rate * ?, 2),
        peak_rate = ROUND(peak_rate * ?, 2),
        off_peak_rate = ROUND(off_peak_rate * ?, 2),
      `;
      params.push(multiplier, multiplier, multiplier, multiplier, multiplier, multiplier, multiplier);
    }

    sql += 'updated_at = CURRENT_TIMESTAMP WHERE 1=1';

    if (district_or_city) {
      sql += ' AND district_or_city = ?';
      params.push(district_or_city);
    }
    if (operator) {
      sql += ' AND operator = ?';
      params.push(operator);
    }

    await run(sql, params);

    await logAudit({
      req,
      action: 'BULK_TARIFF_UPDATE',
      affectedType: 'stations',
      affectedId: 'BULK',
      newValue: { percentage_change: pct, district_or_city, operator, connector_type }
    });

    emitUpdate(req, 'tariff_updated', { bulk: true, percentage_change: pct });

    res.json({ message: `Bulk tariff modification of ${pct > 0 ? '+' : ''}${pct}% applied successfully!` });
  } catch (err) {
    console.error('Bulk tariff error:', err);
    res.status(500).json({ error: 'Failed to apply bulk tariff update.' });
  }
});

module.exports = router;
