const { get, run } = require('../db');
const { parseCsvRows, buildHeaderIndex, cellOf, parseListCell } = require('./csvParser');
const { resolveCoords, isValidTelanganaCoord, HYDERABAD_CENTER } = require('./locations');

const DEFAULT_CONNECTORS = ['CCS-II DC', 'Type-2 AC'];
const DEFAULT_VEHICLES = ['2W', '3W', '4W'];
const DEFAULT_AMENITIES = ['24/7 Security', 'Covered Parking'];

/** Extract explicit kW rating from connector strings such as "CCS-II DC (60 kW)". */
const portPower = (connector) => {
  const kwMatch = String(connector || '').match(/(\d+(?:\.\d+)?)\s*kw/i);
  if (kwMatch) return parseFloat(kwMatch[1]);
  const upper = String(connector || '').toUpperCase();
  if (upper.includes('CCS')) return 60.0;
  if (upper.includes('CHADEMO')) return 50.0;
  if (upper.includes('TYPE-2')) return 22.0;
  if (upper.includes('LECCS') || upper.includes('LEV')) return 7.4;
  if (upper.includes('BHARAT DC')) return 15.0;
  if (upper.includes('BHARAT AC') || upper.includes('3-PIN')) return 3.3;
  return 22.0;
};

/** Normalize vehicle labels ("4-Wheelers", "2-Wheelers (Ather)") into 2W/3W/4W codes. */
const normalizeVehicles = (rawList) => {
  const tokens = new Set();
  for (const item of rawList || []) {
    const s = String(item || '').toLowerCase();
    if (/\b2[\s-]*w|2[\s-]*wheeler|two[\s-]*wheeler|ather|scooter/.test(s)) tokens.add('2W');
    if (/\b3[\s-]*w|3[\s-]*wheeler|three[\s-]*wheeler|auto/.test(s)) tokens.add('3W');
    if (/\b4[\s-]*w|4[\s-]*wheeler|four[\s-]*wheeler|car|suv/.test(s)) tokens.add('4W');
  }
  return tokens.size > 0 ? Array.from(tokens) : DEFAULT_VEHICLES;
};

/** Infer practical amenities for dataset rows that omit an explicit amenities column. */
const inferAmenities = (rawAmenitiesCell, contextText) => {
  if (rawAmenitiesCell) {
    return parseListCell(rawAmenitiesCell, DEFAULT_AMENITIES);
  }
  const amenities = new Set(DEFAULT_AMENITIES);
  const lower = String(contextText || '').toLowerCase();
  if (lower.includes('nh-44') || lower.includes('nh44')) amenities.add('Highway Access: NH-44');
  if (lower.includes('nh-65') || lower.includes('nh65')) amenities.add('Highway Access: NH-65');
  if (lower.includes('nh-163') || lower.includes('nh163')) amenities.add('Highway Access: NH-163');
  if (/(hotel|mall|cafe|coffee|dining|food|resort|plaza|restaurant)/.test(lower)) {
    amenities.add('Cafe / Food Court');
    amenities.add('Restrooms');
  } else if (/(petrol|iocl|bpcl|hpcl|filling|pump)/.test(lower)) {
    amenities.add('Restrooms');
  }
  return Array.from(amenities);
};

/** Parse off-peak range like "23:00-06:00 (Off-Peak)" into start and end strings. */
const parseOffPeakWindow = (raw) => {
  const match = String(raw || '').match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
  if (match) return { start: match[1].padStart(5, '0'), end: match[2].padStart(5, '0') };
  return { start: '23:00', end: '06:00' };
};

/**
 * Import stations from a CSV/TSV string into SQLite (inserts new stations or updates
 * existing ones matched by station_id). Works identically for startup seeding and Admin CSV upload.
 */
async function importStationsFromCsv(fileContent, { upsertExisting = true } = {}) {
  const rows = parseCsvRows(fileContent);
  if (rows.length < 2) {
    return {
      error: 'Dataset is empty or contains only the header row. Add at least one station row.',
      summary: { total_rows: 0, successful_imports: 0, failed_rows: 0, errors: [], warnings: [] },
      new_stations: []
    };
  }

  const index = buildHeaderIndex(rows[0]);
  if (Object.keys(index).length === 0) {
    return {
      error: 'Header row could not be read. First line must contain column names.',
      summary: { total_rows: 0, successful_imports: 0, failed_rows: 0, errors: [], warnings: [] },
      new_stations: []
    };
  }

  const results = {
    total_rows: rows.length - 1,
    successful_imports: 0,
    updated_existing: 0,
    failed_rows: 0,
    errors: [],
    warnings: []
  };
  const newStationsList = [];
  const usedIds = new Set();

  await run('BEGIN TRANSACTION');
  try {
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      try {
        const stationName = cellOf(row, index, [
          'station_name', 'name', 'station', 'bunk_name', 'bunk', 'ev_bunk', 'stationname'
        ]);
        if (!stationName) throw new Error('Station / bunk name is missing');

        let stationId = cellOf(row, index, ['station_id', 'id', 'code', 'stationcode']);
        if (!stationId) {
          stationId = 'TG-EV-' + Math.floor(1000 + Math.random() * 9000);
          while (usedIds.has(stationId) || (await get('SELECT station_id FROM stations WHERE station_id = ?', [stationId]))) {
            stationId = 'TG-EV-' + Math.floor(1000 + Math.random() * 9000);
          }
        }
        usedIds.add(stationId);

        const existing = await get('SELECT station_id FROM stations WHERE station_id = ?', [stationId]);

        const area = cellOf(row, index, ['area', 'locality', 'location', 'place', 'mandal'], 'Hyderabad');
        const city = cellOf(row, index, ['district_or_city', 'city', 'district', 'state'], 'Hyderabad');
        const address = cellOf(row, index, [
          'exact_street_address', 'address', 'street', 'full_address', 'landmark'
        ], `${area}, ${city}`);
        const pincode = cellOf(row, index, ['pincode', 'pin', 'zip', 'postal_code'], '500001');

        let lat = parseFloat(cellOf(row, index, ['latitude', 'lat'], ''));
        let lng = parseFloat(cellOf(row, index, ['longitude', 'lng', 'lon', 'long'], ''));

        if (!isValidTelanganaCoord(lat, lng)) {
          const resolved = resolveCoords(area, city, address, stationName);
          if (resolved) {
            const jitter = () => (Math.random() - 0.5) * 0.004;
            lat = resolved.lat + jitter();
            lng = resolved.lng + jitter();
          } else {
            lat = HYDERABAD_CENTER.lat + (Math.random() - 0.5) * 0.08;
            lng = HYDERABAD_CENTER.lng + (Math.random() - 0.5) * 0.08;
            results.warnings.push({
              row_index: i + 1,
              reason: `"${area}" not recognised — placed near Hyderabad centre. Add coordinates for accuracy.`
            });
          }
        }

        const operator = cellOf(row, index, ['operator', 'provider', 'brand', 'cpo', 'owner_or_operating_entity'], 'TSSPDCL');
        const totalPortsRaw = parseInt(cellOf(row, index, ['total_ports', 'ports', 'chargers', 'num_ports'], '2'), 10);
        const totalPorts = Math.max(1, Math.min(40, Number.isFinite(totalPortsRaw) ? totalPortsRaw : 2));
        const tariffRaw = parseFloat(cellOf(row, index, [
          'tariff_inr_per_kwh', 'tariff', 'rate', 'price', 'price_per_kwh'
        ], '19.5'));
        const tariff = Number.isFinite(tariffRaw) && tariffRaw > 0 ? tariffRaw : 19.5;
        const operatingHours = cellOf(row, index, ['operating_hours', 'hours', 'timing'], '24/7');

        const connectors = parseListCell(
          cellOf(row, index, ['connector_types', 'connectors', 'connector']),
          DEFAULT_CONNECTORS
        );
        const rawVehicles = parseListCell(
          cellOf(row, index, ['supported_vehicles', 'vehicles', 'vehicle_type']),
          DEFAULT_VEHICLES
        );
        const vehicles = normalizeVehicles(rawVehicles);
        const rawAmenitiesCell = cellOf(row, index, ['amenities', 'facilities', 'amenity'], '');
        const amenities = inferAmenities(rawAmenitiesCell, `${stationName} ${address} ${area} ${city}`);
        const offPeakCell = cellOf(row, index, ['free_or_offpeak_time', 'off_peak_time', 'offpeak'], '');
        const offPeak = parseOffPeakWindow(offPeakCell);

        const statusRaw = cellOf(row, index, ['status', 'station_status'], 'Operational');
        const validStatuses = ['Operational', 'Under Maintenance', 'Decommissioned'];
        const normalizedStatus = statusRaw.toLowerCase() === 'active' || statusRaw.toLowerCase() === 'online'
          ? 'Operational'
          : (validStatuses.find((s) => s.toLowerCase() === statusRaw.toLowerCase()) || 'Operational');

        const ccs2Rate = Number((tariff * 1.05).toFixed(2));
        const type2Rate = Number((tariff * 0.85).toFixed(2));
        const leccsRate = Number((tariff * 0.78).toFixed(2));
        const bharatRate = Number((tariff * 0.9).toFixed(2));
        const peakRate = Number((tariff * 1.2).toFixed(2));
        const offPeakRate = Number((tariff * 0.75).toFixed(2));

        if (existing) {
          if (upsertExisting) {
            await run(`
              UPDATE stations SET
                district_or_city = ?, area = ?, station_name = ?, exact_street_address = ?,
                pincode = ?, latitude = ?, longitude = ?, operator = ?,
                connector_types = ?, supported_vehicles = ?, operating_hours = ?,
                total_ports = ?, tariff_inr_per_kwh = ?, ccs2_rate = ?, type2_rate = ?,
                leccs_rate = ?, bharat_rate = ?, peak_rate = ?, off_peak_rate = ?,
                off_peak_start = ?, off_peak_end = ?, amenities = ?, status = ?,
                updated_at = CURRENT_TIMESTAMP
              WHERE station_id = ?
            `, [
              city, area, stationName, address, pincode, lat, lng, operator,
              JSON.stringify(connectors), JSON.stringify(vehicles), operatingHours,
              totalPorts, tariff, ccs2Rate, type2Rate, leccsRate, bharatRate,
              peakRate, offPeakRate, offPeak.start, offPeak.end,
              JSON.stringify(amenities), normalizedStatus, stationId
            ]);

            // Ensure at least totalPorts exist for this station
            for (let p = 1; p <= totalPorts; p++) {
              const connector = connectors[(p - 1) % connectors.length];
              await run(`
                INSERT OR IGNORE INTO charging_ports (id, station_id, port_number, connector_type, max_power_kw, status)
                VALUES (?, ?, ?, ?, ?, 'Available')
              `, [`${stationId}-P${p}`, stationId, p, connector, portPower(connector)]);
            }
            results.updated_existing++;
            results.successful_imports++;
          } else {
            results.warnings.push({ row_index: i + 1, reason: `Station ID "${stationId}" already exists (skipped)` });
            continue;
          }
        } else {
          await run(`
            INSERT INTO stations (
              station_id, district_or_city, area, station_name, exact_street_address,
              pincode, latitude, longitude, operator, connector_types, supported_vehicles,
              operating_hours, total_ports, tariff_inr_per_kwh, ccs2_rate, type2_rate,
              leccs_rate, bharat_rate, peak_rate, off_peak_rate, off_peak_start, off_peak_end,
              idle_fee_per_min, amenities, status, demand_level
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Medium')
          `, [
            stationId, city, area, stationName, address,
            pincode, lat, lng, operator,
            JSON.stringify(connectors), JSON.stringify(vehicles),
            operatingHours, totalPorts, tariff,
            ccs2Rate, type2Rate, leccsRate, bharatRate, peakRate, offPeakRate,
            offPeak.start, offPeak.end, 5.0,
            JSON.stringify(amenities), normalizedStatus
          ]);

          for (let p = 1; p <= totalPorts; p++) {
            const connector = connectors[(p - 1) % connectors.length];
            await run(`
              INSERT OR IGNORE INTO charging_ports (id, station_id, port_number, connector_type, max_power_kw, status)
              VALUES (?, ?, ?, ?, ?, 'Available')
            `, [`${stationId}-P${p}`, stationId, p, connector, portPower(connector)]);
          }
          results.successful_imports++;
        }

        newStationsList.push({
          station_id: stationId,
          station_name: stationName,
          area,
          city,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
          ports: totalPorts,
          tariff
        });
      } catch (err) {
        results.failed_rows++;
        results.errors.push({ row_index: i + 1, reason: err.message });
      }
    }
    await run('COMMIT');
  } catch (err) {
    await run('ROLLBACK');
    throw err;
  }

  return { error: null, summary: results, new_stations: newStationsList };
}

module.exports = {
  importStationsFromCsv,
  portPower,
  normalizeVehicles,
  inferAmenities
};
