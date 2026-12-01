const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { get, run, query } = require('../db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

// Register Customer
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, mobile } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existing = await get('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = 'usr-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);

    await run(`
      INSERT INTO users (id, name, email, password, mobile, role)
      VALUES (?, ?, ?, ?, ?, 'customer')
    `, [userId, name.trim(), email.toLowerCase().trim(), hashedPassword, mobile || '']);

    // Create a default vehicle for the customer
    const vehId = 'veh-' + Date.now().toString(36);
    await run(`
      INSERT INTO vehicles (id, user_id, vehicle_name, vehicle_type, battery_capacity_kwh, max_range_km, connector_type, is_default)
      VALUES (?, ?, 'My Primary EV', '4W', 40.0, 350.0, 'CCS-II DC', 1)
    `, [vehId, userId]);

    const token = jwt.sign(
      { id: userId, name: name.trim(), email: email.toLowerCase().trim(), role: 'customer' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const user = { id: userId, name: name.trim(), email: email.toLowerCase().trim(), role: 'customer', mobile };

    await logAudit({
      req: { user, headers: req.headers, socket: req.socket },
      action: 'USER_REGISTER',
      affectedType: 'user',
      affectedId: userId,
      newValue: { name, email, role: 'customer' }
    });

    res.status(201).json({ message: 'Registration successful', token, user });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await get('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Role verification if requested
    if (role && user.role !== role) {
      return res.status(403).json({
        error: `Selected portal role (${role}) does not match your registered role (${user.role}).`
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        assigned_station_id: user.assigned_station_id
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    delete user.password;

    res.json({
      message: 'Login successful',
      token,
      user
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

// Current profile
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await get('SELECT id, name, email, mobile, role, assigned_station_id, created_at FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    // Fetch user vehicles
    const vehicles = await query('SELECT * FROM vehicles WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [req.user.id]);
    user.vehicles = vehicles;

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user profile.' });
  }
});

// Service Personnel list (for Admin assignment)
router.get('/service-persons', authenticate, async (req, res) => {
  try {
    const technicians = await query(`
      SELECT u.id, u.name, u.email, u.mobile, u.assigned_station_id, s.station_name
      FROM users u
      LEFT JOIN stations s ON u.assigned_station_id = s.station_id
      WHERE u.role = 'service_person'
    `);
    res.json({ technicians });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch service personnel.' });
  }
});

module.exports = router;
