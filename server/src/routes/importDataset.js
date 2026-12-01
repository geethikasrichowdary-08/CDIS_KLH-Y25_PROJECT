const { get, run } = require('../db');
const { logAudit } = require('../utils/auditLogger');
const { parseCsvRows, buildHeaderIndex, cellOf, parseListCell } = require('../utils/csvParser');
const { resolveCoords, isValidTelanganaCoord, HYDERABAD_CENTER } = require('../utils/locations');

const DEFAULT_CONNECTORS = ['CCS-II DC', 'Type-2 AC'];
const DEFAULT_VEHICLES = ['2W', '3W', '4W'];
const DEFAULT_AMENITIES = ['24/7 Security', 'Restrooms', 'Covered Parking'];

const portPower = (connector) => {
  if (connector.includes('CCS')) return 60.0;
  if (connector.includes('Type-2')) return 22.0;
  if (connector.includes('LECCS')) return 7.4;
  if (connector.includes('Bharat')) return 15.0;
  return 22.0;
};

// Bulk Import Stations via CSV / pasted dataset.
// Column order is flexible; headers are matched by name (case / space insensitive).
module.exports = async function importDatasetHandler(req, res) {
  try {
    let fileContent = '';
    if (req.file) {
      fileContent = req.file.buffer.toString('utf-8');
    } else if (req.body.csv_text) {
      fileContent = req.body.csv_text;
    } else {
      return res.status(400).json({ error: 'Please upload a CSV file or paste dataset text.' });
    }

    const rows = parseCsvRows(fileContent);
    if (rows.length < 2) {
      return res.status(400).json({
        error: 'Dataset is empty or contains only the header row. Add at least one station row.'
      });
    }

    const index = buildHeaderIndex(rows[0]);
    if (Object.keys(index).length === 0) {
      return res.status(400).json({ error: 'Header row could not be read. First line must contain column names.' });
    }

    const results = {
      total_rows: rows.length - 1,
      successful_imports: 0,
      failed_rows: 0,
      errors: [],
      warnings: []
    };
    const newStationsList = [];
    const usedIds = new Set();
    const usedNames = new Set();

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      try {
        const stationName = cellOf(row, index, [
          'station_name', 'name', 'station', 'bunk_name', 'bunk', 'ev_bunk', 'stationname'
        ]);
        if (!stationName) throw new Error('Station / bunk name is missing');

        const nameKey = stationName.toLowerCase();
        if (usedNames.has(nameKey)) {
          results.warnings.push({ row_index: i + 1, reason: `Duplicate station name "${stationName}" skipped` });
          results.failed_rows++;
          continue;
        }

        let stationId = cellOf(row, index, ['station_id', 'id', 'code', 'stationcode']);
        if (!stationId) {
          stationId = 'TG-EV-' + Math.floor(1000 + Math.random() * 9000);
        }
        while (usedIds.has(stationId) || (await get('SELECT station_id FROM stations WHERE station_id = ?', [stationId]))) {
          stationId = stationId.replace(/-X\d+$/, '') + '-X' + Math.floor(10 + Math.random() * 90);
        }
        usedIds.add(stationId);
        usedNames.add(nameKey);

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
            const jitter = () => (Math.random() - 0.5) * 0.006;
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

        const operator = cellOf(row, index, ['operator', 'provider', 'brand', 'cpo'], 'TSSPDCL');
        const totalPortsRaw = parseInt(cellOf(row, index, ['total_ports', 'ports', 'chargers', 'num_ports'], '4'), 10);
        const totalPorts = Math.max(1, Math.min(40, Number.isFinite(totalPortsRaw) ? totalPortsRaw : 4));
        const tariffRaw = parseFloat(cellOf(row, index, [
          'tariff_inr_per_kwh', 'tariff', 'rate', 'price', 'price_per_kwh'
        ], '19.5'));
        const tariff = Number.isFinite(tariffRaw) && tariffRaw > 0 ? tariffRaw : 19.5;
        const operatingHours = cellOf(row, index, ['operating_hours', 'hours', 'timing'], '24/7');

        const connectors = parseListCell(cellOf(row, index, ['connector_types', 'connectors', 'connector']), DEFAULT_CONNECTORS);
        const vehicles = parseListCell(cellOf(row, index, ['supported_vehicles', 'vehicles', 'vehicle_type']), DEFAULT_VEHICLES);
        const amenities = parseListCell(cellOf(row, index, ['amenities', 'facilities', 'amenity']), DEFAULT_AMENITIES);
        const statusRaw = cellOf(row, index, ['status', 'station_status'], 'Operational');

        const validStatuses = ['Operational', 'Under Maintenance', 'Decommissioned'];
        const status = validStatuses.find((s) => s.toLowerCase() === statusRaw.toLowerCase()) || 'Operational';

        await run(`
          INSERT INTO stations (
            station_id, district_or_city, area, station_name, exact_street_address,
            pincode, latitude, longitude, operator, connector_types, supported_vehicles,
            operating_hours, total_ports, tariff_inr_per_kwh, ccs2_rate, type2_rate,
            leccs_rate, bharat_rate, peak_rate, off_peak_rate, idle_fee_per_min,
            amenities, status, demand_level
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Medium')
        `, [
          stationId, city, area, stationName, address,
          pincode, lat, lng, operator,
          JSON.stringify(connectors), JSON.stringify(vehicles),
          operatingHours, totalPorts, tariff,
          Number((tariff * 1.08).toFixed(2)),
          Number((tariff * 0.86).toFixed(2)),
          Number((tariff * 0.82).toFixed(2)),
          Number((tariff * 0.92).toFixed(2)),
          Number((tariff * 1.25).toFixed(2)),
          Number((tariff * 0.75).toFixed(2)),
          5.0,
          JSON.stringify(amenities), status
        ]);

        // Create a live charging port for every bay so the bunk is immediately bookable.
        for (let p = 1; p <= totalPorts; p++) {
          const connector = connectors[(p - 1) % connectors.length];
          await run(`
            INSERT INTO charging_ports (id, station_id, port_number, connector_type, max_power_kw, status)
            VALUES (?, ?, ?, ?, ?, 'Available')
          `, [`${stationId}-P${p}`, stationId, p, connector, portPower(connector)]);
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
        results.successful_imports++;
      } catch (err) {
        results.failed_rows++;
        results.errors.push({ row_index: i + 1, reason: err.message });
      }
    }

    await logAudit({
      req,
      action: 'CSV_BULK_IMPORT',
      affectedType: 'stations',
      affectedId: 'IMPORT',
      newValue: { successful: results.successful_imports, failed: results.failed_rows }
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('station_created', { bulk: true, count: results.successful_imports });
      io.emit('station_availability_updated', {});
    }

    res.json({
      message: results.successful_imports > 0
        ? `Dataset imported: ${results.successful_imports} EV bunk(s) added and now visible on the portal.`
        : 'No rows could be imported. Check the row errors below.',
      summary: results,
      new_stations: newStationsList
    });
  } catch (err) {
    console.error('CSV import error:', err);
    res.status(500).json({ error: 'Server error during dataset processing: ' + err.message });
  }
};
