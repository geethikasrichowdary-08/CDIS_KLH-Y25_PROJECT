const express = require('express');
const { query, get, run } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

// Get reviews for station
router.get('/:stationId', async (req, res) => {
  try {
    const reviews = await query(`
      SELECT r.*, u.name as customer_name
      FROM reviews r
      JOIN users u ON r.user_id = u.id
      WHERE r.station_id = ? AND r.is_hidden = 0
      ORDER BY r.created_at DESC
    `, [req.params.stationId]);

    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews.' });
  }
});

// Submit review
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      station_id, booking_id, rating, cleanliness, safety,
      waiting_time, staff_behaviour, charging_speed,
      payment_experience, parking_availability, review_text
    } = req.body;

    if (!station_id || !rating) {
      return res.status(400).json({ error: 'Station ID and star rating are required.' });
    }

    const revId = 'REV-' + Date.now().toString(36).toUpperCase();

    await run(`
      INSERT INTO reviews (
        id, station_id, booking_id, user_id, user_name, rating,
        cleanliness, safety, waiting_time, staff_behaviour,
        charging_speed, payment_experience, parking_availability,
        review_text, verified_badge
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `, [
      revId, station_id, booking_id || null, req.user.id, req.user.name,
      parseFloat(rating), parseFloat(cleanliness) || 5, parseFloat(safety) || 5,
      parseFloat(waiting_time) || 5, parseFloat(staff_behaviour) || 5,
      parseFloat(charging_speed) || 5, parseFloat(payment_experience) || 5,
      parseFloat(parking_availability) || 5, review_text || ''
    ]);

    res.status(201).json({ message: 'Review submitted successfully! Thank you for rating.', review_id: revId });
  } catch (err) {
    console.error('Review submit error:', err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

// Admin toggle review visibility
router.put('/:id/visibility', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { is_hidden } = req.body;
    await run('UPDATE reviews SET is_hidden = ? WHERE id = ?', [is_hidden ? 1 : 0, req.params.id]);
    res.json({ message: `Review visibility set to ${is_hidden ? 'Hidden' : 'Visible'}.` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update review visibility.' });
  }
});

module.exports = router;
