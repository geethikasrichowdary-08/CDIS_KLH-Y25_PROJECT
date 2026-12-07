const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { run, get, query, initDb } = require('./db');
const { importStationsFromCsv } = require('./utils/datasetImporter');

const ensureFullDatasetLoaded = async () => {
  const datasetPath = path.resolve(__dirname, '../data/telangana_ev_dataset.csv');
  if (!fs.existsSync(datasetPath)) return;

  const marker = await get("SELECT station_id FROM stations WHERE station_id = 'TS-EV-001'");
  if (marker) return;

  const csvContent = fs.readFileSync(datasetPath, 'utf-8');
  const { summary } = await importStationsFromCsv(csvContent, { upsertExisting: false });
  console.log(`Loaded ${summary?.successful_imports || 0} stations from telangana_ev_dataset.csv`);
};

const seedDatabase = async () => {
  await initDb();

  const userCount = await get('SELECT COUNT(*) as count FROM users');
  if (userCount.count > 0) {
    await ensureFullDatasetLoaded();
    console.log('Database already seeded, skipping seed.');
    return;
  }

  console.log('Seeding Telangana EV database...');

  const hashedPasswordAdmin = await bcrypt.hash('Admin@123', 10);
  const hashedPasswordService = await bcrypt.hash('Service@123', 10);
  const hashedPasswordCustomer = await bcrypt.hash('Customer@123', 10);

  // 1. Users
  await run(`
    INSERT INTO users (id, name, email, password, mobile, role, assigned_station_id) VALUES
    ('usr-admin-1', 'Srikanth Reddy (TSREDCO Director)', 'admin@telanganaev.gov.in', ?, '+91 98490 12345', 'admin', NULL),
    ('usr-service-1', 'K. Ramesh Kumar (Station Head)', 'service@telanganaev.gov.in', ?, '+91 94401 56789', 'service_person', 'TG-HYD-001'),
    ('usr-service-2', 'P. Venkat Rao (Field Engineer)', 'service2@telanganaev.gov.in', ?, '+91 98852 33445', 'service_person', 'TG-HYD-002'),
    ('usr-cust-1', 'Ananya Sharma', 'customer@gmail.com', ?, '+91 99890 87654', 'customer', NULL),
    ('usr-cust-2', 'Mohammed Abdul Rahim', 'abdul.rahim@gmail.com', ?, '+91 91770 11223', 'customer', NULL);
  `, [
    hashedPasswordAdmin,
    hashedPasswordService,
    hashedPasswordService,
    hashedPasswordCustomer,
    hashedPasswordCustomer
  ]);

  // 2. Stations (Hyderabad & Telangana)
  const stations = [
    {
      station_id: 'TG-HYD-001',
      district_or_city: 'Hyderabad',
      area: 'Gachibowli',
      station_name: 'TSSPDCL Smart Hub - Gachibowli IT Corridor',
      exact_street_address: 'Near Bio-Diversity Junction, Old Mumbai Highway, Gachibowli',
      pincode: '500032',
      latitude: 17.4399,
      longitude: 78.3684,
      operator: 'TSSPDCL',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'LECCS', 'Bharat DC-001']),
      supported_vehicles: JSON.stringify(['2W', '3W', '4W']),
      operating_hours: '24/7',
      total_ports: 8,
      tariff_inr_per_kwh: 19.5,
      ccs2_rate: 20.5,
      type2_rate: 16.0,
      leccs_rate: 14.5,
      bharat_rate: 17.0,
      peak_rate: 23.5,
      off_peak_rate: 14.0,
      idle_fee_per_min: 5.0,
      amenities: JSON.stringify(['24/7 Security', 'Restrooms', 'Cafe / Food Court', 'Covered Parking', 'Free WiFi']),
      status: 'Operational',
      demand_level: 'High',
      assigned_service_person_id: 'usr-service-1'
    },
    {
      station_id: 'TG-HYD-002',
      district_or_city: 'Hyderabad',
      area: 'HITEC City',
      station_name: 'Tata Power EZ Charge - Cyber Towers Mega Hub',
      exact_street_address: 'Opp. Cyber Gateway, HITEC City Main Rd, Madhapur',
      pincode: '500081',
      latitude: 17.4504,
      longitude: 78.3808,
      operator: 'Tata Power EZ Charge',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'LECCS']),
      supported_vehicles: JSON.stringify(['2W', '3W', '4W']),
      operating_hours: '24/7',
      total_ports: 6,
      tariff_inr_per_kwh: 21.0,
      ccs2_rate: 21.0,
      type2_rate: 16.5,
      leccs_rate: 15.0,
      bharat_rate: 18.0,
      peak_rate: 24.5,
      off_peak_rate: 15.0,
      idle_fee_per_min: 5.0,
      amenities: JSON.stringify(['24/7 Security', 'Restrooms', 'Cafe / Food Court', 'Covered Parking']),
      status: 'Operational',
      demand_level: 'High',
      assigned_service_person_id: 'usr-service-2'
    },
    {
      station_id: 'TG-HYD-003',
      district_or_city: 'Hyderabad',
      area: 'Madhapur',
      station_name: 'Fortum Charge & Drive - Inorbit Mall Hub',
      exact_street_address: 'Inorbit Mall Parking Level P2, Mindspace, Madhapur',
      pincode: '500081',
      latitude: 17.4334,
      longitude: 78.3867,
      operator: 'Fortum Charge & Drive',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC']),
      supported_vehicles: JSON.stringify(['4W']),
      operating_hours: '10:00 AM - 11:00 PM',
      total_ports: 4,
      tariff_inr_per_kwh: 22.5,
      ccs2_rate: 22.5,
      type2_rate: 17.0,
      leccs_rate: 15.5,
      bharat_rate: 18.5,
      peak_rate: 25.0,
      off_peak_rate: 16.0,
      idle_fee_per_min: 6.0,
      amenities: JSON.stringify(['Restrooms', 'Cafe / Food Court', 'Covered Parking', '24/7 Security']),
      status: 'Operational',
      demand_level: 'Medium',
      assigned_service_person_id: 'usr-service-1'
    },
    {
      station_id: 'TG-HYD-004',
      district_or_city: 'Hyderabad',
      area: 'Kukatpally',
      station_name: 'Jio-bp pulse Supercharger - KPHB Colony',
      exact_street_address: 'Plot 45, Road No. 1, Near KPHB Metro Station, Kukatpally',
      pincode: '500072',
      latitude: 17.4938,
      longitude: 78.3995,
      operator: 'Jio-bp pulse',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'Bharat DC-001']),
      supported_vehicles: JSON.stringify(['2W', '3W', '4W']),
      operating_hours: '24/7',
      total_ports: 6,
      tariff_inr_per_kwh: 18.5,
      ccs2_rate: 19.5,
      type2_rate: 15.5,
      leccs_rate: 14.0,
      bharat_rate: 16.5,
      peak_rate: 22.0,
      off_peak_rate: 13.5,
      idle_fee_per_min: 4.0,
      amenities: JSON.stringify(['24/7 Security', 'Restrooms', 'Cafe / Food Court']),
      status: 'Operational',
      demand_level: 'High',
      assigned_service_person_id: 'usr-service-2'
    },
    {
      station_id: 'TG-HYD-005',
      district_or_city: 'Hyderabad',
      area: 'Banjara Hills',
      station_name: 'Statiq HyperCharge - Road No. 12 Banjara Hills',
      exact_street_address: 'Beside Taj Krishna, Road No. 1, Banjara Hills',
      pincode: '500034',
      latitude: 17.4165,
      longitude: 78.4482,
      operator: 'Statiq',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'LECCS']),
      supported_vehicles: JSON.stringify(['2W', '4W']),
      operating_hours: '24/7',
      total_ports: 4,
      tariff_inr_per_kwh: 20.0,
      ccs2_rate: 20.0,
      type2_rate: 16.0,
      leccs_rate: 14.5,
      bharat_rate: 17.0,
      peak_rate: 23.0,
      off_peak_rate: 14.5,
      idle_fee_per_min: 5.0,
      amenities: JSON.stringify(['Covered Parking', '24/7 Security', 'Restrooms']),
      status: 'Operational',
      demand_level: 'Medium',
      assigned_service_person_id: 'usr-service-1'
    },
    {
      station_id: 'TG-HYD-006',
      district_or_city: 'Hyderabad',
      area: 'Secunderabad',
      station_name: 'TSSPDCL Station - Clock Tower Hub',
      exact_street_address: 'Opp. Secunderabad Railway Station North Gate, Station Rd',
      pincode: '500003',
      latitude: 17.4399,
      longitude: 78.4983,
      operator: 'TSSPDCL',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'LECCS', 'Bharat DC-001']),
      supported_vehicles: JSON.stringify(['2W', '3W', '4W']),
      operating_hours: '24/7',
      total_ports: 8,
      tariff_inr_per_kwh: 18.0,
      ccs2_rate: 18.5,
      type2_rate: 14.5,
      leccs_rate: 13.5,
      bharat_rate: 15.5,
      peak_rate: 21.0,
      off_peak_rate: 13.0,
      idle_fee_per_min: 4.0,
      amenities: JSON.stringify(['24/7 Security', 'Restrooms']),
      status: 'Operational',
      demand_level: 'High',
      assigned_service_person_id: 'usr-service-2'
    },
    {
      station_id: 'TG-HYD-007',
      district_or_city: 'Hyderabad',
      area: 'LB Nagar',
      station_name: 'Zeon Charging - LB Nagar Ring Road Express',
      exact_street_address: 'Near Sagar Ring Road Flyover, Inner Ring Road, LB Nagar',
      pincode: '500074',
      latitude: 17.3457,
      longitude: 78.5522,
      operator: 'Zeon Charging',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'Bharat DC-001']),
      supported_vehicles: JSON.stringify(['2W', '3W', '4W']),
      operating_hours: '24/7',
      total_ports: 6,
      tariff_inr_per_kwh: 19.0,
      ccs2_rate: 20.0,
      type2_rate: 15.5,
      leccs_rate: 14.0,
      bharat_rate: 16.5,
      peak_rate: 22.5,
      off_peak_rate: 14.0,
      idle_fee_per_min: 4.5,
      amenities: JSON.stringify(['Highway Access: NH-65', '24/7 Security', 'Restrooms', 'Cafe / Food Court']),
      status: 'Operational',
      demand_level: 'High',
      assigned_service_person_id: 'usr-service-1'
    },
    {
      station_id: 'TG-HYD-008',
      district_or_city: 'Hyderabad',
      area: 'Uppal',
      station_name: 'Kazam EV Park - Uppal Metro Interchange',
      exact_street_address: 'Beside Uppal Cricket Stadium & Metro Pillar 924',
      pincode: '500039',
      latitude: 17.4018,
      longitude: 78.5599,
      operator: 'Kazam EV',
      connector_types: JSON.stringify(['Type-2 AC', 'LECCS', 'Bharat DC-001']),
      supported_vehicles: JSON.stringify(['2W', '3W']),
      operating_hours: '06:00 AM - 11:00 PM',
      total_ports: 4,
      tariff_inr_per_kwh: 15.5,
      ccs2_rate: 18.0,
      type2_rate: 15.5,
      leccs_rate: 13.5,
      bharat_rate: 15.0,
      peak_rate: 19.0,
      off_peak_rate: 12.0,
      idle_fee_per_min: 3.5,
      amenities: JSON.stringify(['Covered Parking', 'Restrooms']),
      status: 'Operational',
      demand_level: 'Medium',
      assigned_service_person_id: 'usr-service-2'
    },
    {
      station_id: 'TG-HYD-009',
      district_or_city: 'Rangareddy',
      area: 'Shamshabad',
      station_name: 'Tata Power EZ Charge - RGIA Airport Plaza Hub',
      exact_street_address: 'Public Transportation Center, Rajiv Gandhi Intl Airport, Shamshabad',
      pincode: '500409',
      latitude: 17.2403,
      longitude: 78.4294,
      operator: 'Tata Power EZ Charge',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC']),
      supported_vehicles: JSON.stringify(['4W']),
      operating_hours: '24/7',
      total_ports: 8,
      tariff_inr_per_kwh: 22.0,
      ccs2_rate: 22.0,
      type2_rate: 17.0,
      leccs_rate: 15.5,
      bharat_rate: 18.0,
      peak_rate: 25.5,
      off_peak_rate: 16.0,
      idle_fee_per_min: 6.0,
      amenities: JSON.stringify(['Highway Access: NH-44', '24/7 Security', 'Restrooms', 'Cafe / Food Court', 'Covered Parking']),
      status: 'Operational',
      demand_level: 'High',
      assigned_service_person_id: 'usr-service-1'
    },
    {
      station_id: 'TG-HYD-010',
      district_or_city: 'Medchal-Malkajgiri',
      area: 'Kompally',
      station_name: 'Zeon Highway Express - Kompally NH-44 Oasis',
      exact_street_address: 'NH-44 Nagpur Highway, Near Cine Planet, Kompally',
      pincode: '500100',
      latitude: 17.5451,
      longitude: 78.4877,
      operator: 'Zeon Charging',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'LECCS']),
      supported_vehicles: JSON.stringify(['2W', '4W']),
      operating_hours: '24/7',
      total_ports: 6,
      tariff_inr_per_kwh: 20.0,
      ccs2_rate: 20.5,
      type2_rate: 16.0,
      leccs_rate: 14.5,
      bharat_rate: 17.0,
      peak_rate: 23.5,
      off_peak_rate: 14.5,
      idle_fee_per_min: 5.0,
      amenities: JSON.stringify(['Highway Access: NH-44', 'Cafe / Food Court', 'Restrooms', '24/7 Security']),
      status: 'Operational',
      demand_level: 'Low',
      assigned_service_person_id: 'usr-service-2'
    },
    {
      station_id: 'TG-HYD-011',
      district_or_city: 'Warangal',
      area: 'Kazipet',
      station_name: 'TSSPDCL Smart Station - Warangal Highway Junction',
      exact_street_address: 'Near Kazipet Railway Station Rd, NH-163 Junction, Warangal',
      pincode: '506003',
      latitude: 17.9784,
      longitude: 79.5074,
      operator: 'TSSPDCL',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC', 'Bharat DC-001']),
      supported_vehicles: JSON.stringify(['2W', '3W', '4W']),
      operating_hours: '24/7',
      total_ports: 4,
      tariff_inr_per_kwh: 17.5,
      ccs2_rate: 18.0,
      type2_rate: 14.0,
      leccs_rate: 13.0,
      bharat_rate: 15.0,
      peak_rate: 20.5,
      off_peak_rate: 12.5,
      idle_fee_per_min: 4.0,
      amenities: JSON.stringify(['24/7 Security', 'Restrooms', 'Cafe / Food Court']),
      status: 'Operational',
      demand_level: 'Medium',
      assigned_service_person_id: 'usr-service-1'
    },
    {
      station_id: 'TG-HYD-012',
      district_or_city: 'Suryapet',
      area: 'Suryapet Highway Hub',
      station_name: 'Jio-bp pulse 120kW Supercharger - NH-65 Midway',
      exact_street_address: '7 Hill Food Court, Vijayawada-Hyderabad Expressway, NH-65, Suryapet',
      pincode: '508213',
      latitude: 17.1439,
      longitude: 79.6239,
      operator: 'Jio-bp pulse',
      connector_types: JSON.stringify(['CCS-II DC', 'Type-2 AC']),
      supported_vehicles: JSON.stringify(['4W']),
      operating_hours: '24/7',
      total_ports: 6,
      tariff_inr_per_kwh: 21.5,
      ccs2_rate: 21.5,
      type2_rate: 16.5,
      leccs_rate: 15.0,
      bharat_rate: 18.0,
      peak_rate: 24.5,
      off_peak_rate: 15.5,
      idle_fee_per_min: 5.5,
      amenities: JSON.stringify(['Highway Access: NH-65', 'Cafe / Food Court', 'Restrooms', '24/7 Security', 'Covered Parking']),
      status: 'Operational',
      demand_level: 'High',
      assigned_service_person_id: 'usr-service-2'
    }
  ];

  for (const st of stations) {
    await run(`
      INSERT INTO stations (
        station_id, district_or_city, area, station_name, exact_street_address,
        pincode, latitude, longitude, operator, connector_types, supported_vehicles,
        operating_hours, total_ports, tariff_inr_per_kwh, ccs2_rate, type2_rate,
        leccs_rate, bharat_rate, peak_rate, off_peak_rate, idle_fee_per_min,
        amenities, status, demand_level, assigned_service_person_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      st.station_id, st.district_or_city, st.area, st.station_name, st.exact_street_address,
      st.pincode, st.latitude, st.longitude, st.operator, st.connector_types, st.supported_vehicles,
      st.operating_hours, st.total_ports, st.tariff_inr_per_kwh, st.ccs2_rate, st.type2_rate,
      st.leccs_rate, st.bharat_rate, st.peak_rate, st.off_peak_rate, st.idle_fee_per_min,
      st.amenities, st.status, st.demand_level, st.assigned_service_person_id
    ]);

    // Create ports for each station
    const connectors = JSON.parse(st.connector_types);
    const statuses = ['Available', 'Available', 'Charging', 'Available', 'Reserved', 'Faulty'];
    for (let p = 1; p <= st.total_ports; p++) {
      const conn = connectors[(p - 1) % connectors.length];
      let pStatus = 'Available';
      if (st.station_id === 'TG-HYD-001' && p === 4) pStatus = 'Faulty';
      else if (st.station_id === 'TG-HYD-001' && p === 2) pStatus = 'Charging';
      else if (st.station_id === 'TG-HYD-002' && p === 3) pStatus = 'Reserved';
      else if (st.station_id === 'TG-HYD-002' && p === 5) pStatus = 'Under Maintenance';
      else if (p % 3 === 0) pStatus = 'Charging';

      await run(`
        INSERT INTO charging_ports (id, station_id, port_number, connector_type, max_power_kw, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        `${st.station_id}-P${p}`,
        st.station_id,
        p,
        conn,
        conn.includes('DC') ? 60.0 : 22.0,
        pStatus
      ]);
    }
  }

  // 3. Customer Vehicles
  await run(`
    INSERT INTO vehicles (id, user_id, vehicle_name, vehicle_type, battery_capacity_kwh, max_range_km, connector_type, registration_no, is_default)
    VALUES
    ('veh-1', 'usr-cust-1', 'Tata Nexon EV Max', '4W', 40.5, 437.0, 'CCS-II DC', 'TS 09 EA 2024', 1),
    ('veh-2', 'usr-cust-1', 'Ather 450X Gen 3', '2W', 3.7, 146.0, 'LECCS', 'TS 07 EQ 8812', 0),
    ('veh-3', 'usr-cust-2', 'MG ZS EV Long Range', '4W', 50.3, 461.0, 'CCS-II DC', 'TS 08 EX 5500', 1);
  `);

  // 4. Sample Bookings
  await run(`
    INSERT INTO bookings (
      id, user_id, station_id, port_id, vehicle_id, booking_date, start_time, end_time,
      connector_type, estimated_kwh, tariff_per_kwh, total_amount, idle_fee,
      payment_method, payment_status, booking_status, qr_code_data, otp_pin
    ) VALUES
    ('TG-BK-7701', 'usr-cust-1', 'TG-HYD-001', 'TG-HYD-001-P2', 'veh-1', '2026-11-30', '14:00', '15:00', 'CCS-II DC', 28.5, 20.5, 584.25, 0.0, 'UPI (PhonePe)', 'Paid', 'Active', 'TG-EV-SESSION:TG-BK-7701:VALID', '4821'),
    ('TG-BK-7702', 'usr-cust-1', 'TG-HYD-002', 'TG-HYD-002-P1', 'veh-1', '2026-12-01', '10:00', '11:00', 'CCS-II DC', 30.0, 21.0, 630.00, 0.0, 'Card (HDFC Visa)', 'Paid', 'Upcoming', 'TG-EV-SESSION:TG-BK-7702:VALID', '9103'),
    ('TG-BK-7690', 'usr-cust-1', 'TG-HYD-003', 'TG-HYD-003-P2', 'veh-1', '2026-11-28', '16:00', '17:00', 'CCS-II DC', 25.0, 22.5, 562.50, 0.0, 'UPI (Google Pay)', 'Paid', 'Completed', 'TG-EV-SESSION:TG-BK-7690:DONE', '3329'),
    ('TG-BK-7685', 'usr-cust-2', 'TG-HYD-004', 'TG-HYD-004-P1', 'veh-3', '2026-11-29', '18:30', '19:30', 'CCS-II DC', 35.0, 19.5, 682.50, 0.0, 'UPI (Paytm)', 'Paid', 'Completed', 'TG-EV-SESSION:TG-BK-7685:DONE', '5512');
  `);

  // 5. Faults and SLA Timers
  const now = new Date();
  const deadline4h = new Date(now.getTime() + 3.5 * 60 * 60 * 1000).toISOString();
  const deadlineOverdue = new Date(now.getTime() - 1.2 * 60 * 60 * 1000).toISOString();

  await run(`
    INSERT INTO faults (
      id, station_id, port_id, reported_by, assigned_to, fault_type, description,
      severity, sla_hours, sla_deadline, status, root_cause, technician_notes, reported_at
    ) VALUES
    ('FLT-2026-001', 'TG-HYD-001', 'TG-HYD-001-P4', 'usr-admin-1', 'usr-service-1', 'Connector Gun Damage', 'CCS-II lock pin mechanism stuck; safety latch not disengaging.', 'Critical', 4.0, ?, 'Open', NULL, NULL, datetime('now', '-30 minutes')),
    ('FLT-2026-002', 'TG-HYD-002', 'TG-HYD-002-P5', 'usr-admin-1', 'usr-service-2', 'Power Fluctuation', 'Over-voltage surge detected by smart meter. Port shut down for safety.', 'High', 4.0, ?, 'Overdue', NULL, 'Under diagnosis with TSSPDCL local substation team.', datetime('now', '-5 hours')),
    ('FLT-2026-003', 'TG-HYD-003', 'TG-HYD-003-P3', 'usr-service-1', 'usr-service-1', 'Network / OCPP Offline', 'OCPP 1.6-J connection dropped due to local 4G modem reset.', 'Medium', 2.0, datetime('now', '+1 hour'), 'In Progress', 'Network / OCPP Offline', 'Replaced sim card and cycled modem power. Verifying telemetry.', datetime('now', '-1 hour'));
  `, [deadline4h, deadlineOverdue]);

  // 6. Safety Alerts
  await run(`
    INSERT INTO safety_alerts (
      id, station_id, port_id, alert_type, severity, description, assigned_to, status, recommended_action
    ) VALUES
    ('SFT-001', 'TG-HYD-001', 'TG-HYD-001-P4', 'Charger Overheating', 'Critical', 'Port 4 internal heat sensor reached 72°C during peak fast-charging session.', 'usr-service-1', 'New', 'Emergency auto-throttled. Inspect liquid cooling coolant level & radiator fan immediately.'),
    ('SFT-002', 'TG-HYD-002', 'TG-HYD-002-P5', 'Power Fluctuation', 'High', 'Voltage spike of 465V AC measured on 3-phase grid line L2.', 'usr-service-2', 'Acknowledged', 'Check isolation transformer tap settings and surge arrester health.'),
    ('SFT-003', 'TG-HYD-004', 'TG-HYD-004-P2', 'Emergency Stop Activation', 'Medium', 'Physical E-stop button pressed manually by customer in parking bay.', 'usr-service-2', 'Resolved', 'Physical inspection completed. No fire or cable injury. E-stop reset.');
  `);

  // 7. Spare Parts Requests
  await run(`
    INSERT INTO spare_parts_requests (
      id, station_id, requested_by, item_name, quantity, urgency, notes, status
    ) VALUES
    ('SPR-101', 'TG-HYD-001', 'usr-service-1', 'CCS-II DC Heavy Cable & Gun 5m', 1, 'Critical', 'Required for Port 4 replacement latch assembly.', 'Pending'),
    ('SPR-102', 'TG-HYD-002', 'usr-service-2', 'Schneider 63A 4P MCB Surge Protector', 2, 'High', 'Replacement for surge suppressor bay.', 'Approved'),
    ('SPR-103', 'TG-HYD-001', 'usr-service-1', 'RFID & Dynamic QR Display Module', 1, 'Medium', 'Sunlight glare protective glass cracked.', 'Completed');
  `);

  // 8. Maintenance Checklists
  const checklistItems = JSON.stringify([
    { id: 1, title: 'Cable wear and insulation resistance check', status: 'Pass', notes: 'No cuts or insulation cracking observed' },
    { id: 2, title: 'Earthing test (Resistance < 2 Ohms)', status: 'Pass', notes: 'Measured 1.2 Ohms on test pit' },
    { id: 3, title: 'Cooling fan & ventilation intake check', status: 'Pass', notes: 'Cleaned intake dust filter' },
    { id: 4, title: 'Emergency stop push-button test', status: 'Pass', notes: 'Instantly trips high-voltage contactor in 40ms' },
    { id: 5, title: 'Payment QR and screen display check', status: 'Pass', notes: 'Contrast and brightness verified' },
    { id: 6, title: 'Connector gun cleanliness & contact pin check', status: 'Pass', notes: 'Cleaned with dielectric contact spray' },
    { id: 7, title: 'OCPP 1.6-J Cloud heartbeat latency check', status: 'Pass', notes: 'Ping 38ms to central TSREDCO server' },
    { id: 8, title: 'Fire safety equipment & dry chemical extinguisher', status: 'Pass', notes: 'Pressure gauge in green band, certified valid till 2027' },
    { id: 9, title: 'CCTV camera view & IR night illumination check', status: 'Pass', notes: 'Both lenses clean, feed live' }
  ]);

  await run(`
    INSERT INTO maintenance_checklists (
      id, station_id, technician_id, technician_name, checklist_type, items_json, overall_result, technician_notes
    ) VALUES
    ('MNT-001', 'TG-HYD-001', 'usr-service-1', 'K. Ramesh Kumar', 'Weekly', ?, 'Pass', 'Station in prime condition. All high-voltage interlocks functioning normally.');
  `, [checklistItems]);

  // 9. Reviews
  await run(`
    INSERT INTO reviews (
      id, station_id, booking_id, user_id, user_name, rating, cleanliness, safety,
      waiting_time, staff_behaviour, charging_speed, payment_experience, parking_availability,
      review_text, verified_badge
    ) VALUES
    ('REV-001', 'TG-HYD-001', 'TG-BK-7690', 'usr-cust-1', 'Ananya Sharma', 4.8, 5, 5, 4.5, 5, 5, 5, 4.5, 'Superb charging experience at Gachibowli! Fast 60kW DC charging took my Nexon EV from 20% to 80% in just 42 minutes. Clean restrooms and good cafe nearby.', 1),
    ('REV-002', 'TG-HYD-002', 'TG-BK-7685', 'usr-cust-2', 'Mohammed Abdul Rahim', 4.7, 4.5, 5, 4.0, 4.5, 5, 5, 4.5, 'Very reliable Tata Power station in Cyber Towers. Easy UPI scan and OTP start. Station head Ramesh was polite and helped with cable handling.', 1),
    ('REV-003', 'TG-HYD-004', NULL, 'usr-cust-1', 'Ananya Sharma', 4.5, 4.0, 4.5, 4.0, 4.0, 4.8, 4.5, 4.0, 'Great location right near KPHB metro station. Well-lit at night with security guard on duty.', 1);
  `);

  // 10. Favourites
  await run(`
    INSERT INTO favourites (id, user_id, station_id) VALUES
    ('fav-1', 'usr-cust-1', 'TG-HYD-001'),
    ('fav-2', 'usr-cust-1', 'TG-HYD-002');
  `);

  // 11. Offers & Coupons
  await run(`
    INSERT INTO offers_coupons (id, code, discount_percent, max_discount, min_amount, description, valid_till) VALUES
    ('CPN-1', 'TELANGANA_EV', 15.0, 100.0, 300.0, 'Get 15% off up to ₹100 on your first EV charging session in Telangana', '2027-12-31'),
    ('CPN-2', 'NIGHT_CHARGE', 25.0, 150.0, 250.0, 'Super Off-Peak discount 25% for night charging between 11 PM to 6 AM', '2027-12-31'),
    ('CPN-3', 'WEEKEND_DRIVE', 10.0, 75.0, 200.0, '10% discount on all Telangana highway charging stations', '2027-12-31');
  `);

  // 12. Notifications
  await run(`
    INSERT INTO notifications (id, user_id, role_target, title, message, type, is_read, action_url) VALUES
    ('NOTIF-1', 'usr-cust-1', 'customer', 'Booking Confirmed (TG-BK-7701)', 'Your 1-hour fast charging slot at TSSPDCL Gachibowli is active. QR Pass and OTP ready.', 'booking', 0, '/bookings'),
    ('NOTIF-2', 'usr-cust-1', 'customer', 'Off-Peak Tariff Active!', 'Save up to 30% charging between 11:00 PM and 6:00 AM at all TSSPDCL & Tata Power hubs.', 'promo', 0, '/tariffs'),
    ('NOTIF-3', NULL, 'admin', 'Critical SLA Alert - FLT-2026-001', 'Connector lock failure at Gachibowli Port 4. SLA timer running (3.5h remaining).', 'fault', 0, '/admin/faults'),
    ('NOTIF-4', 'usr-service-1', 'service_person', 'New Safety Alert Assigned', 'Charger Overheating reported on Port 4. Please execute emergency coolant inspection.', 'safety', 0, '/service/safety');
  `);

  // 13. Audit Logs
  await run(`
    INSERT INTO audit_logs (id, user_id, user_name, user_role, action, affected_record_type, affected_record_id, old_value, new_value, ip_address) VALUES
    ('AUD-1', 'usr-admin-1', 'Srikanth Reddy (TSREDCO Director)', 'admin', 'TARIFF_UPDATE', 'station', 'TG-HYD-001', 'Base Rate: 18.5/kWh', 'Base Rate: 19.5/kWh', '125.16.88.4'),
    ('AUD-2', 'usr-admin-1', 'Srikanth Reddy (TSREDCO Director)', 'admin', 'FAULT_DISPATCH', 'fault', 'FLT-2026-001', 'None', 'Assigned to K. Ramesh Kumar with 4h SLA', '125.16.88.4'),
    ('AUD-3', 'usr-service-1', 'K. Ramesh Kumar (Station Head)', 'service_person', 'MAINTENANCE_LOG', 'maintenance_checklist', 'MNT-001', 'None', 'Completed 9-point weekly safety inspection (PASS)', '183.82.10.9');
  `);

  await ensureFullDatasetLoaded();
  console.log('Telangana EV database seeded successfully!');
};

module.exports = { seedDatabase };
