/**
 * @module core/csv
 * Tiny RFC-4180-compatible CSV parser supporting quoted fields, escaped quotes
 * (`""`), embedded commas, and embedded CRLF/LF newlines. Zero dependencies.
 */

interface CsvState {
  readonly rows: string[][];
  row: string[];
  field: string;
  inQuotes: boolean;
}

function handleQuotedChar(s: CsvState, raw: string, i: number): number {
  const ch = raw[i] ?? '';
  if (ch === '"' && raw[i + 1] === '"') {
    s.field += '"';
    return i + 1;
  }
  if (ch === '"') s.inQuotes = false;
  else s.field += ch;
  return i;
}

function handlePlainChar(s: CsvState, raw: string, i: number): number {
  const ch = raw[i] ?? '';
  if (ch === '"') {
    s.inQuotes = true;
    return i;
  }
  if (ch === ',') {
    s.row.push(s.field);
    s.field = '';
    return i;
  }
  if (ch === '\r' || ch === '\n') {
    s.row.push(s.field);
    s.rows.push(s.row);
    s.row = [];
    s.field = '';
    return ch === '\r' && raw[i + 1] === '\n' ? i + 1 : i;
  }
  s.field += ch;
  return i;
}

function parseCsvMatrix(raw: string): string[][] {
  const state: CsvState = { rows: [], row: [], field: '', inQuotes: false };
  let i = 0;
  while (i < raw.length) {
    i = (state.inQuotes ? handleQuotedChar(state, raw, i) : handlePlainChar(state, raw, i)) + 1;
  }
  if (state.field.length > 0 || state.row.length > 0) {
    state.row.push(state.field);
    state.rows.push(state.row);
  }
  return state.rows;
}

/**
 * Parses CSV text with a header row into an array of trimmed key-value objects.
 * Skips completely blank lines.
 */
export function parseCsv(raw: string): readonly Record<string, string>[] {
  const cleaned = raw.replace(/^\uFEFF/, '');
  if (!cleaned.trim()) return [];
  const matrix = parseCsvMatrix(cleaned).filter((r) => r.some((cell) => cell.trim().length > 0));
  const headerRow = matrix[0];
  if (!headerRow) return [];
  const headers = headerRow.map((h) => h.trim().toLowerCase());

  return matrix.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    for (let i = 0; i < headers.length; i += 1) {
      const key = headers[i];
      if (key) record[key] = (cells[i] ?? '').trim();
    }
    return record;
  });
}
