const express = require('express');
const { query, get, run } = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/auditLogger');

const router = express.Router();

// Helper to broadcast socket events
const emitUpdate = (req, event, data) => {
  const io = req.app.get('io');
  if (io) io.emit(event, data);
};

// Search / List stations
router.get('/', async (req, res) => {
  try {
    const {
      q,
      pincode,
      area,
      district,
      operator,
      connector,
      vehicle,
      amenity,
      available_only,
      highest_rated,
      cheapest,
      sort
    } = req.query;

    let sql = `
      SELECT s.*, 
             u.name as service_person_name,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Available') as available_ports,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Charging') as charging_ports,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Faulty') as faulty_ports,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Under Maintenance') as maintenance_ports,
             COALESCE((SELECT AVG(rating) FROM reviews r WHERE r.station_id = s.station_id AND r.is_hidden = 0), 4.5) as avg_rating,
             COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.station_id = s.station_id AND r.is_hidden = 0), 0) as total_reviews
      FROM stations s
      LEFT JOIN users u ON s.assigned_service_person_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (q) {
      sql += ` AND (s.station_name LIKE ? OR s.area LIKE ? OR s.district_or_city LIKE ? OR s.pincode LIKE ? OR s.exact_street_address LIKE ? OR s.operator LIKE ? OR s.station_id LIKE ?)`;
      const term = `%${q}%`;
      params.push(term, term, term, term, term, term, term);
    }
    if (pincode) {
      sql += ` AND s.pincode = ?`;
      params.push(pincode);
    }
    if (area) {
      sql += ` AND s.area LIKE ?`;
      params.push(`%${area}%`);
    }
    if (district) {
      sql += ` AND s.district_or_city LIKE ?`;
      params.push(`%${district}%`);
    }
    if (operator) {
      sql += ` AND s.operator LIKE ?`;
      params.push(`%${operator}%`);
    }
    if (connector) {
      sql += ` AND s.connector_types LIKE ?`;
      params.push(`%${connector}%`);
    }
    if (vehicle) {
      sql += ` AND s.supported_vehicles LIKE ?`;
      params.push(`%${vehicle}%`);
    }
    if (amenity) {
      sql += ` AND s.amenities LIKE ?`;
      params.push(`%${amenity}%`);
    }

    // Sorting and ordering
    if (cheapest === 'true' || sort === 'cheapest') {
      sql += ` ORDER BY s.tariff_inr_per_kwh ASC`;
    } else if (highest_rated === 'true' || sort === 'rating') {
      sql += ` ORDER BY avg_rating DESC`;
    } else {
      sql += ` ORDER BY s.demand_level = 'High' DESC, s.station_id ASC`;
    }

    const stations = await query(sql, params);

    // Parse JSON columns
    const formatted = stations.map(st => {
      let connectors = [];
      let vehicles = [];
      let amenities = [];
      try { connectors = JSON.parse(st.connector_types); } catch(e) { connectors = [st.connector_types]; }
      try { vehicles = JSON.parse(st.supported_vehicles); } catch(e) { vehicles = [st.supported_vehicles]; }
      try { amenities = JSON.parse(st.amenities); } catch(e) { amenities = [st.amenities]; }

      return {
        ...st,
        connector_types: connectors,
        supported_vehicles: vehicles,
        amenities: amenities,
        avg_rating: Number(Number(st.avg_rating).toFixed(1)),
        is_available: st.available_ports > 0
      };
    });

    let result = formatted;
    if (available_only === 'true') {
      result = result.filter(s => s.available_ports > 0);
    }

    res.json({ stations: result });
  } catch (err) {
    console.error('Fetch stations error:', err);
    res.status(500).json({ error: 'Failed to fetch charging stations.' });
  }
});

// Auto-suggestion endpoint returning districts, areas, pincodes, and stations from live DB
router.get('/locations', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const rows = await query(`
      SELECT s.station_id, s.district_or_city, s.area, s.station_name, s.exact_street_address,
             s.pincode, s.latitude, s.longitude, s.operator, s.tariff_inr_per_kwh, s.total_ports,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Available') as available_ports
      FROM stations s
      ORDER BY s.district_or_city ASC, s.area ASC, s.station_name ASC
    `);

    const districtMap = new Map();
    const areaMap = new Map();
    const stationItems = [];

    for (const r of rows) {
      const distKey = String(r.district_or_city || '').trim().toLowerCase();
      if (distKey) {
        const prev = districtMap.get(distKey) || {
          type: 'district',
          label: r.district_or_city,
          subtitle: 'Telangana District / City',
          district: r.district_or_city,
          searchValue: r.district_or_city,
          latSum: 0,
          lngSum: 0,
          count: 0
        };
        prev.latSum += Number(r.latitude);
        prev.lngSum += Number(r.longitude);
        prev.count += 1;
        districtMap.set(distKey, prev);
      }

      const areaKey = `${String(r.area || '').trim().toLowerCase()}|${distKey}`;
      if (r.area) {
        const prev = areaMap.get(areaKey) || {
          type: 'area',
          label: r.area,
          subtitle: `${r.district_or_city}${r.pincode ? ` • ${r.pincode}` : ''}`,
          area: r.area,
          district: r.district_or_city,
          pincode: r.pincode,
          searchValue: r.area,
          latSum: 0,
          lngSum: 0,
          count: 0
        };
        prev.latSum += Number(r.latitude);
        prev.lngSum += Number(r.longitude);
        prev.count += 1;
        areaMap.set(areaKey, prev);
      }

      stationItems.push({
        type: 'station',
        station_id: r.station_id,
        label: r.station_name,
        subtitle: `${r.area}, ${r.district_or_city}${r.pincode ? ` - ${r.pincode}` : ''} • ${r.operator}`,
        area: r.area,
        district: r.district_or_city,
        pincode: r.pincode,
        address: r.exact_street_address,
        operator: r.operator,
        tariff_inr_per_kwh: r.tariff_inr_per_kwh,
        available_ports: r.available_ports,
        total_ports: r.total_ports,
        searchValue: r.station_name,
        lat: Number(r.latitude),
        lng: Number(r.longitude)
      });
    }

    const districts = Array.from(districtMap.values()).map((d) => ({
      type: d.type,
      label: d.label,
      subtitle: `${d.subtitle} • ${d.count} Station${d.count > 1 ? 's' : ''}`,
      district: d.district,
      searchValue: d.searchValue,
      station_count: d.count,
      lat: Number((d.latSum / d.count).toFixed(6)),
      lng: Number((d.lngSum / d.count).toFixed(6))
    }));

    const areas = Array.from(areaMap.values()).map((a) => ({
      type: a.type,
      label: a.label,
      subtitle: `${a.subtitle} • ${a.count} Station${a.count > 1 ? 's' : ''}`,
      area: a.area,
      district: a.district,
      pincode: a.pincode,
      searchValue: a.searchValue,
      station_count: a.count,
      lat: Number((a.latSum / a.count).toFixed(6)),
      lng: Number((a.lngSum / a.count).toFixed(6))
    }));

    let combined = [...areas, ...districts, ...stationItems];
    if (q) {
      combined = combined.filter((item) =>
        `${item.label} ${item.subtitle} ${item.pincode || ''} ${item.address || ''} ${item.station_id || ''}`
          .toLowerCase()
          .includes(q)
      );
    }

    res.json({
      total_stations: rows.length,
      districts,
      areas,
      stations: stationItems,
      suggestions: q ? combined.slice(0, 20) : combined
    });
  } catch (err) {
    console.error('Locations autocomplete error:', err);
    res.status(500).json({ error: 'Failed to load location suggestions.' });
  }
});

// Get single station with ports and reviews
router.get('/:id', async (req, res) => {
  try {
    const station = await get(`
      SELECT s.*, 
             u.name as service_person_name,
             u.mobile as service_person_mobile,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Available') as available_ports,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Charging') as charging_ports,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Faulty') as faulty_ports,
             COALESCE((SELECT AVG(rating) FROM reviews r WHERE r.station_id = s.station_id AND r.is_hidden = 0), 4.5) as avg_rating,
             COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.station_id = s.station_id AND r.is_hidden = 0), 0) as total_reviews
      FROM stations s
      LEFT JOIN users u ON s.assigned_service_person_id = u.id
      WHERE s.station_id = ?
    `, [req.params.id]);

    if (!station) {
      return res.status(404).json({ error: 'Station not found.' });
    }

    try { station.connector_types = JSON.parse(station.connector_types); } catch(e) { station.connector_types = []; }
    try { station.supported_vehicles = JSON.parse(station.supported_vehicles); } catch(e) { station.supported_vehicles = []; }
    try { station.amenities = JSON.parse(station.amenities); } catch(e) { station.amenities = []; }
    station.avg_rating = Number(Number(station.avg_rating).toFixed(1));

    // Get ports
    const ports = await query(`
      SELECT * FROM charging_ports WHERE station_id = ? ORDER BY port_number ASC
    `, [req.params.id]);

    // Get verified reviews
    const reviews = await query(`
      SELECT * FROM reviews WHERE station_id = ? AND is_hidden = 0 ORDER BY created_at DESC
    `, [req.params.id]);

    res.json({ station, ports, reviews });
  } catch (err) {
    console.error('Station details error:', err);
    res.status(500).json({ error: 'Failed to fetch station details.' });
  }
});

// Live port availability for a station
router.get('/:id/availability', async (req, res) => {
  try {
    const ports = await query(`
      SELECT id, port_number, connector_type, max_power_kw, status, updated_at
      FROM charging_ports
      WHERE station_id = ?
      ORDER BY port_number ASC
    `, [req.params.id]);

    res.json({ station_id: req.params.id, ports });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch port availability.' });
  }
});

// Update port status (Admin or Service Person)
router.post('/:id/ports/:portId/status', authenticate, requireRole('admin', 'service_person'), async (req, res) => {
  try {
    const { status } = req.body;
    const { id: stationId, portId } = req.params;

    const validStatuses = ['Available', 'Charging', 'Reserved', 'Faulty', 'Offline', 'Under Maintenance'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    // Check service person assignment
    if (req.user.role === 'service_person') {
      const user = await get('SELECT assigned_station_id FROM users WHERE id = ?', [req.user.id]);
      if (user.assigned_station_id !== stationId) {
        return res.status(403).json({ error: 'You are only authorized to manage your assigned station.' });
      }
    }

    const currentPort = await get('SELECT status FROM charging_ports WHERE id = ?', [portId]);

    await run(`
      UPDATE charging_ports SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND station_id = ?
    `, [status, portId, stationId]);

    await logAudit({
      req,
      action: 'PORT_STATUS_UPDATE',
      affectedType: 'charging_port',
      affectedId: portId,
      oldValue: currentPort ? currentPort.status : null,
      newValue: status
    });

    emitUpdate(req, 'port_status_changed', { station_id: stationId, port_id: portId, status });
    emitUpdate(req, 'station_availability_updated', { station_id: stationId });

    res.json({ message: 'Port status updated successfully', portId, status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update port status.' });
  }
});

// Toggle Favourite
router.post('/:id/favourite', authenticate, async (req, res) => {
  try {
    const existing = await get('SELECT id FROM favourites WHERE user_id = ? AND station_id = ?', [req.user.id, req.params.id]);
    let isFavourite = false;

    if (existing) {
      await run('DELETE FROM favourites WHERE id = ?', [existing.id]);
      isFavourite = false;
    } else {
      const favId = 'fav-' + Date.now().toString(36);
      await run('INSERT INTO favourites (id, user_id, station_id) VALUES (?, ?, ?)', [favId, req.user.id, req.params.id]);
      isFavourite = true;
    }

    res.json({ message: isFavourite ? 'Station saved to favourites' : 'Station removed from favourites', isFavourite });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle favourite station.' });
  }
});

// Get user favourites
router.get('/user/favourites', authenticate, async (req, res) => {
  try {
    const favourites = await query(`
      SELECT f.id as fav_id, s.*,
             (SELECT COUNT(*) FROM charging_ports cp WHERE cp.station_id = s.station_id AND cp.status = 'Available') as available_ports,
             COALESCE((SELECT AVG(rating) FROM reviews r WHERE r.station_id = s.station_id AND r.is_hidden = 0), 4.5) as avg_rating
      FROM favourites f
      JOIN stations s ON f.station_id = s.station_id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `, [req.user.id]);

    const formatted = favourites.map(st => {
      try { st.connector_types = JSON.parse(st.connector_types); } catch(e) { st.connector_types = []; }
      try { st.supported_vehicles = JSON.parse(st.supported_vehicles); } catch(e) { st.supported_vehicles = []; }
      try { st.amenities = JSON.parse(st.amenities); } catch(e) { st.amenities = []; }
      st.avg_rating = Number(Number(st.avg_rating).toFixed(1));
      return st;
    });

    res.json({ favourites: formatted });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch favourite stations.' });
  }
});

// Admin Create Station
router.post('/', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const {
      station_id, district_or_city, area, station_name, exact_street_address,
      pincode, latitude, longitude, operator, connector_types, supported_vehicles,
      operating_hours, total_ports, tariff_inr_per_kwh, ccs2_rate, type2_rate,
      leccs_rate, bharat_rate, peak_rate, off_peak_rate, idle_fee_per_min,
      amenities, status, assigned_service_person_id
    } = req.body;

    if (!station_id || !station_name || !district_or_city || !area || !latitude || !longitude) {
      return res.status(400).json({ error: 'Station ID, Name, District, Area, Lat, and Long are required.' });
    }

    const existing = await get('SELECT station_id FROM stations WHERE station_id = ?', [station_id]);
    if (existing) {
      return res.status(400).json({ error: `Station with ID ${station_id} already exists.` });
    }

    const connStr = Array.isArray(connector_types) ? JSON.stringify(connector_types) : (connector_types || JSON.stringify(['CCS-II DC', 'Type-2 AC']));
    const vehStr = Array.isArray(supported_vehicles) ? JSON.stringify(supported_vehicles) : (supported_vehicles || JSON.stringify(['2W', '4W']));
    const amenStr = Array.isArray(amenities) ? JSON.stringify(amenities) : (amenities || JSON.stringify(['24/7 Security']));

    await run(`
      INSERT INTO stations (
        station_id, district_or_city, area, station_name, exact_street_address,
        pincode, latitude, longitude, operator, connector_types, supported_vehicles,
        operating_hours, total_ports, tariff_inr_per_kwh, ccs2_rate, type2_rate,
        leccs_rate, bharat_rate, peak_rate, off_peak_rate, idle_fee_per_min,
        amenities, status, assigned_service_person_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      station_id, district_or_city, area, station_name, exact_street_address || '',
      pincode || '500001', parseFloat(latitude), parseFloat(longitude), operator || 'TSSPDCL',
      connStr, vehStr, operating_hours || '24/7', parseInt(total_ports) || 4,
      parseFloat(tariff_inr_per_kwh) || 19.0, parseFloat(ccs2_rate) || 20.0,
      parseFloat(type2_rate) || 16.0, parseFloat(leccs_rate) || 14.5,
      parseFloat(bharat_rate) || 17.0, parseFloat(peak_rate) || 23.0,
      parseFloat(off_peak_rate) || 14.0, parseFloat(idle_fee_per_min) || 5.0,
      amenStr, status || 'Operational', assigned_service_person_id || null
    ]);

    // Create ports
    const connectors = JSON.parse(connStr);
    const portsCount = parseInt(total_ports) || 4;
    for (let p = 1; p <= portsCount; p++) {
      const conn = connectors[(p - 1) % connectors.length];
      await run(`
        INSERT INTO charging_ports (id, station_id, port_number, connector_type, max_power_kw, status)
        VALUES (?, ?, ?, ?, ?, 'Available')
      `, [`${station_id}-P${p}`, station_id, p, conn, conn.includes('DC') ? 60.0 : 22.0]);
    }

    await logAudit({
      req,
      action: 'STATION_CREATE',
      affectedType: 'station',
      affectedId: station_id,
      newValue: req.body
    });

    emitUpdate(req, 'station_created', { station_id, station_name });

    res.status(201).json({ message: 'Station created successfully with ports.', station_id });
  } catch (err) {
    console.error('Create station error:', err);
    res.status(500).json({ error: 'Failed to create charging station.' });
  }
});

// Admin Update Station
router.put('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const stationId = req.params.id;
    const oldStation = await get('SELECT * FROM stations WHERE station_id = ?', [stationId]);
    if (!oldStation) return res.status(404).json({ error: 'Station not found.' });

    const {
      station_name, district_or_city, area, exact_street_address, pincode,
      operator, operating_hours, status, demand_level, assigned_service_person_id,
      tariff_inr_per_kwh, ccs2_rate, type2_rate, leccs_rate, bharat_rate,
      peak_rate, off_peak_rate, idle_fee_per_min
    } = req.body;

    await run(`
      UPDATE stations SET
        station_name = COALESCE(?, station_name),
        district_or_city = COALESCE(?, district_or_city),
        area = COALESCE(?, area),
        exact_street_address = COALESCE(?, exact_street_address),
        pincode = COALESCE(?, pincode),
        operator = COALESCE(?, operator),
        operating_hours = COALESCE(?, operating_hours),
        status = COALESCE(?, status),
        demand_level = COALESCE(?, demand_level),
        assigned_service_person_id = COALESCE(?, assigned_service_person_id),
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
      station_name, district_or_city, area, exact_street_address, pincode,
      operator, operating_hours, status, demand_level, assigned_service_person_id,
      tariff_inr_per_kwh, ccs2_rate, type2_rate, leccs_rate, bharat_rate,
      peak_rate, off_peak_rate, idle_fee_per_min,
      stationId
    ]);

    await logAudit({
      req,
      action: 'STATION_UPDATE',
      affectedType: 'station',
      affectedId: stationId,
      oldValue: oldStation,
      newValue: req.body
    });

    emitUpdate(req, 'station_updated', { station_id: stationId });

    res.json({ message: 'Station updated successfully.' });
  } catch (err) {
    console.error('Update station error:', err);
    res.status(500).json({ error: 'Failed to update station.' });
  }
});

// Admin Delete / Deactivate Station
router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const stationId = req.params.id;
    const oldStation = await get('SELECT * FROM stations WHERE station_id = ?', [stationId]);
    if (!oldStation) return res.status(404).json({ error: 'Station not found.' });

    await run('DELETE FROM charging_ports WHERE station_id = ?', [stationId]);
    await run('DELETE FROM stations WHERE station_id = ?', [stationId]);

    await logAudit({
      req,
      action: 'STATION_DELETE',
      affectedType: 'station',
      affectedId: stationId,
      oldValue: oldStation,
      newValue: 'DELETED'
    });

    emitUpdate(req, 'station_deleted', { station_id: stationId });

    res.json({ message: 'Station deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete station.' });
  }
});

module.exports = router;
