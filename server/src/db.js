const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const defaultDbPath = path.resolve(__dirname, '../data/telangana_ev.db');
// Serverless filesystems are read-only apart from /tmp, so the deployed copy of
// the database lives there and is reseeded on each cold start.
const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : (process.env.VERCEL ? path.join('/tmp', 'telangana_ev.db') : defaultDbPath);
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite database:', err.message);
  } else {
    console.log('Connected to SQLite database at', dbPath);
  }
});

// Helper for promises
const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const initDb = async () => {
  // Enable foreign keys
  await run(`PRAGMA foreign_keys = ON;`);

  // Users
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      mobile TEXT,
      role TEXT NOT NULL CHECK(role IN ('customer', 'admin', 'service_person')),
      assigned_station_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Stations
  await run(`
    CREATE TABLE IF NOT EXISTS stations (
      station_id TEXT PRIMARY KEY,
      district_or_city TEXT NOT NULL,
      area TEXT NOT NULL,
      station_name TEXT NOT NULL,
      exact_street_address TEXT NOT NULL,
      pincode TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      operator TEXT NOT NULL,
      connector_types TEXT NOT NULL,
      supported_vehicles TEXT NOT NULL,
      operating_hours TEXT NOT NULL,
      total_ports INTEGER NOT NULL,
      tariff_inr_per_kwh REAL NOT NULL,
      ccs2_rate REAL DEFAULT 20.5,
      type2_rate REAL DEFAULT 16.0,
      leccs_rate REAL DEFAULT 15.0,
      bharat_rate REAL DEFAULT 17.5,
      peak_rate REAL DEFAULT 24.0,
      off_peak_rate REAL DEFAULT 14.5,
      off_peak_start TEXT DEFAULT '23:00',
      off_peak_end TEXT DEFAULT '06:00',
      idle_fee_per_min REAL DEFAULT 5.0,
      amenities TEXT NOT NULL,
      status TEXT DEFAULT 'Operational',
      demand_level TEXT DEFAULT 'Medium',
      assigned_service_person_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Charging Ports
  await run(`
    CREATE TABLE IF NOT EXISTS charging_ports (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      port_number INTEGER NOT NULL,
      connector_type TEXT NOT NULL,
      max_power_kw REAL DEFAULT 60.0,
      status TEXT DEFAULT 'Available' CHECK(status IN ('Available', 'Charging', 'Reserved', 'Faulty', 'Offline', 'Under Maintenance')),
      current_booking_id TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (station_id) REFERENCES stations(station_id) ON DELETE CASCADE
    );
  `);

  // Customer Vehicles
  await run(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      vehicle_name TEXT NOT NULL,
      vehicle_type TEXT NOT NULL CHECK(vehicle_type IN ('2W', '3W', '4W')),
      battery_capacity_kwh REAL NOT NULL,
      max_range_km REAL NOT NULL,
      connector_type TEXT NOT NULL,
      registration_no TEXT,
      is_default INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Bookings
  await run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      port_id TEXT NOT NULL,
      vehicle_id TEXT,
      booking_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      connector_type TEXT NOT NULL,
      estimated_kwh REAL NOT NULL,
      tariff_per_kwh REAL NOT NULL,
      total_amount REAL NOT NULL,
      idle_fee REAL DEFAULT 0.0,
      payment_method TEXT DEFAULT 'UPI',
      payment_status TEXT DEFAULT 'Paid' CHECK(payment_status IN ('Paid', 'Refunded', 'Pending')),
      booking_status TEXT DEFAULT 'Upcoming' CHECK(booking_status IN ('Upcoming', 'Active', 'Completed', 'Cancelled', 'Rescheduled')),
      qr_code_data TEXT NOT NULL,
      otp_pin TEXT NOT NULL,
      refund_status TEXT DEFAULT 'None',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (station_id) REFERENCES stations(station_id),
      FOREIGN KEY (port_id) REFERENCES charging_ports(id)
    );
  `);

  // Waitlist
  await run(`
    CREATE TABLE IF NOT EXISTS waitlists (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      connector_type TEXT,
      preferred_time TEXT,
      status TEXT DEFAULT 'Waiting' CHECK(status IN ('Waiting', 'Offered', 'Accepted', 'Expired')),
      offer_expires_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (station_id) REFERENCES stations(station_id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Faults
  await run(`
    CREATE TABLE IF NOT EXISTS faults (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      port_id TEXT NOT NULL,
      reported_by TEXT,
      assigned_to TEXT,
      fault_type TEXT NOT NULL,
      description TEXT,
      severity TEXT DEFAULT 'High' CHECK(severity IN ('Low', 'Medium', 'High', 'Critical')),
      sla_hours REAL DEFAULT 4.0,
      sla_deadline DATETIME,
      status TEXT DEFAULT 'Open' CHECK(status IN ('Open', 'In Progress', 'Repaired', 'Overdue')),
      root_cause TEXT,
      technician_notes TEXT,
      repair_proof_url TEXT,
      reported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      repaired_at DATETIME,
      FOREIGN KEY (station_id) REFERENCES stations(station_id),
      FOREIGN KEY (port_id) REFERENCES charging_ports(id)
    );
  `);

  // Safety Alerts
  await run(`
    CREATE TABLE IF NOT EXISTS safety_alerts (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      port_id TEXT,
      alert_type TEXT NOT NULL,
      severity TEXT NOT NULL CHECK(severity IN ('Low', 'Medium', 'High', 'Critical')),
      description TEXT,
      assigned_to TEXT,
      status TEXT DEFAULT 'New' CHECK(status IN ('New', 'Acknowledged', 'In Progress', 'Resolved')),
      recommended_action TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      FOREIGN KEY (station_id) REFERENCES stations(station_id)
    );
  `);

  // Spare Parts Requests
  await run(`
    CREATE TABLE IF NOT EXISTS spare_parts_requests (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      requested_by TEXT NOT NULL,
      item_name TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      urgency TEXT DEFAULT 'Medium' CHECK(urgency IN ('Low', 'Medium', 'High', 'Critical')),
      notes TEXT,
      status TEXT DEFAULT 'Pending' CHECK(status IN ('Pending', 'Approved', 'Rejected', 'Completed')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (station_id) REFERENCES stations(station_id),
      FOREIGN KEY (requested_by) REFERENCES users(id)
    );
  `);

  // Maintenance Checklists
  await run(`
    CREATE TABLE IF NOT EXISTS maintenance_checklists (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      technician_id TEXT NOT NULL,
      technician_name TEXT,
      checklist_type TEXT DEFAULT 'Weekly',
      items_json TEXT NOT NULL,
      overall_result TEXT DEFAULT 'Pass',
      technician_notes TEXT,
      photo_url TEXT,
      completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (station_id) REFERENCES stations(station_id),
      FOREIGN KEY (technician_id) REFERENCES users(id)
    );
  `);

  // Reviews & Ratings
  await run(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      station_id TEXT NOT NULL,
      booking_id TEXT,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      rating REAL NOT NULL,
      cleanliness REAL DEFAULT 5,
      safety REAL DEFAULT 5,
      waiting_time REAL DEFAULT 5,
      staff_behaviour REAL DEFAULT 5,
      charging_speed REAL DEFAULT 5,
      payment_experience REAL DEFAULT 5,
      parking_availability REAL DEFAULT 5,
      review_text TEXT,
      verified_badge INTEGER DEFAULT 1,
      is_hidden INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (station_id) REFERENCES stations(station_id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Favourite Stations
  await run(`
    CREATE TABLE IF NOT EXISTS favourites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, station_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (station_id) REFERENCES stations(station_id)
    );
  `);

  // Notifications
  await run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      role_target TEXT DEFAULT 'all',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'info',
      is_read INTEGER DEFAULT 0,
      action_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Audit Logs
  await run(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_name TEXT,
      user_role TEXT,
      action TEXT NOT NULL,
      affected_record_type TEXT,
      affected_record_id TEXT,
      old_value TEXT,
      new_value TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Coupons / Promo
  await run(`
    CREATE TABLE IF NOT EXISTS offers_coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_percent REAL NOT NULL,
      max_discount REAL NOT NULL,
      min_amount REAL DEFAULT 0,
      description TEXT,
      valid_till TEXT,
      is_active INTEGER DEFAULT 1
    );
  `);

  console.log('Database tables verified and initialized.');
};

module.exports = {
  db,
  query,
  get,
  run,
  initDb
};
