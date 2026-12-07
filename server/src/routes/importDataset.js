const { logAudit } = require('../utils/auditLogger');
const { importStationsFromCsv } = require('../utils/datasetImporter');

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

    const { error, summary, new_stations } = await importStationsFromCsv(fileContent, { upsertExisting: true });
    if (error) {
      return res.status(400).json({ error });
    }

    await logAudit({
      req,
      action: 'CSV_BULK_IMPORT',
      affectedType: 'stations',
      affectedId: 'IMPORT',
      newValue: {
        successful: summary.successful_imports,
        updated: summary.updated_existing,
        failed: summary.failed_rows
      }
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('station_created', { bulk: true, count: summary.successful_imports });
      io.emit('station_availability_updated', {});
    }

    const addedOnly = summary.successful_imports - (summary.updated_existing || 0);
    const updatedOnly = summary.updated_existing || 0;

    res.json({
      message: summary.successful_imports > 0
        ? `Dataset recognised & imported: ${addedOnly} new bunk(s) added${updatedOnly > 0 ? `, ${updatedOnly} existing bunk(s) updated` : ''} and live on the map.`
        : 'No rows could be imported. Check the row errors below.',
      summary,
      new_stations: new_stations.slice(0, 60)
    });
  } catch (err) {
    console.error('CSV import error:', err);
    res.status(500).json({ error: 'Server error during dataset processing: ' + err.message });
  }
};
