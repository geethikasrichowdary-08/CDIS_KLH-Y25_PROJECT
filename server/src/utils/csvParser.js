// Robust CSV / TSV parser for admin dataset uploads.
// Handles quoted fields (including commas, quotes and line breaks inside quotes),
// Excel-style BOM, and comma / semicolon / tab delimiters.

const stripBom = (text) => (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);

const detectDelimiter = (text) => {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim() !== '') || '';
  const counts = {
    ',': (firstLine.match(/,/g) || []).length,
    ';': (firstLine.match(/;/g) || []).length,
    '\t': (firstLine.match(/\t/g) || []).length
  };
  if (counts['\t'] > counts[','] && counts['\t'] > counts[';']) return '\t';
  if (counts[';'] > counts[',']) return ';';
  return ',';
};

const parseCsvRows = (rawText) => {
  const text = stripBom(String(rawText || ''));
  const delimiter = detectDelimiter(text);

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (char === '\n') {
      row.push(field.trim());
      field = '';
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
    } else if (char === '\r') {
      // ignore, handled by \n
    } else {
      field += char;
    }
  }

  // Last field / row
  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }

  return rows;
};

const normalizeHeader = (h) =>
  String(h || '')
    .toLowerCase()
    .replace(/[\s_\-./]+/g, '');

const buildHeaderIndex = (headerRow) => {
  const index = {};
  headerRow.forEach((h, i) => {
    const key = normalizeHeader(h);
    if (key && index[key] === undefined) index[key] = i;
  });
  return index;
};

const cellOf = (row, index, variants, fallback = '') => {
  for (const variant of variants) {
    const key = normalizeHeader(variant);
    const col = index[key];
    if (col !== undefined) {
      const value = row[col];
      if (value !== undefined && String(value).trim() !== '') return String(value).trim();
    }
  }
  return fallback;
};

// Parse list-like cells: JSON array, "A; B; C", "A | B" or "A, B"
const parseListCell = (value, fallback = []) => {
  if (!value) return fallback;
  const raw = String(value).trim();
  if (!raw) return fallback;

  if (raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch (e) {
      // fall through to delimiter split
    }
  }

  return raw
    .replace(/^\[|\]$/g, '')
    .split(/[;|,]/)
    .map((v) => v.replace(/^["']|["']$/g, '').trim())
    .filter(Boolean);
};

module.exports = { parseCsvRows, buildHeaderIndex, cellOf, parseListCell, normalizeHeader };
