const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { seedDatabase } = require('./seed');
const authRoutes = require('./routes/authRoutes');
const stationRoutes = require('./routes/stationRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const tariffRoutes = require('./routes/tariffRoutes');
const faultRoutes = require('./routes/faultRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Route handlers broadcast through req.app.get('io'). In a serverless runtime
// there is no persistent socket server, so provide an inert emitter that keeps
// the same API and simply drops events.
const realtimeStub = {
  emit() {},
  to() { return this; },
  in() { return this; },
  on() {},
  sockets: { sockets: new Map() }
};
app.set('io', realtimeStub);

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads if any
app.use('/uploads', express.static(process.env.UPLOAD_DIR || path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/stations', stationRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/tariffs', tariffRoutes);
app.use('/api/faults', faultRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    system: 'Telangana EV Charge & Route Slot Booking Portal',
    timestamp: new Date().toISOString()
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

// Seed once per process; reused by the long-running server and by the
// serverless handler so a cold start only initialises the database once.
let preparePromise = null;
const prepare = () => {
  if (!preparePromise) {
    preparePromise = seedDatabase().catch((err) => {
      preparePromise = null;
      throw err;
    });
  }
  return preparePromise;
};

module.exports = { app, prepare };
