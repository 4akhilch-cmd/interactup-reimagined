/**
 * InteractUp Operations Backend — Google Apps Script Web App
 *
 * Paste this entire file into Extensions -> Apps Script inside your Google Sheet,
 * then Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * Copy the resulting `/exec` URL into Vercel as:
 *   - ENQUIRY_WEBHOOK_URL   (receives POST JSON from /api/enquiry)
 *   - CONTENT_SHEET_CSV_URL (serves GET CSV to /api/content)
 */

var ENQUIRY_HEADERS = [
  'submittedAt',
  'type',
  'name',
  'email',
  'org',
  'city',
  'trackId',
  'message',
  'userAgent',
];

var CONTENT_HEADERS = ['name', 'tag', 'summary', 'href', 'start', 'end'];

function trimUserAgent_(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }
  return sheet;
}

function escapeCsvCell_(value) {
  var str = value instanceof Date ? value.toISOString() : String(value == null ? '' : value);
  if (/[",\r\n]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function sheetToCsv_(sheet) {
  var values = sheet.getDataRange().getValues();
  var lines = [];
  for (var i = 0; i < values.length; i += 1) {
    var row = values[i];
    var cells = [];
    for (var j = 0; j < row.length; j += 1) {
      cells.push(escapeCsvCell_(row[j]));
    }
    lines.push(cells.join(','));
  }
  return lines.join('\r\n');
}

/**
 * POST handler for `/api/enquiry` (campus chapters, partner briefs, member enquiries).
 * Appends a structured row to the "Enquiries" tab and returns `{ "ok": true }`.
 */
function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet_(ss, 'Enquiries', ENQUIRY_HEADERS);
  var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
  var d = JSON.parse(raw);

  sheet.appendRow([
    d.submittedAt || new Date().toISOString(),
    d.kind || d.type || 'enquiry',
    d.name || '',
    d.email || '',
    d.org || '',
    d.city || '',
    d.trackId || '',
    d.message || '',
    trimUserAgent_(d.userAgent),
  ]);

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
    ContentService.MimeType.JSON,
  );
}

/**
 * GET handler for `/api/content`.
 * Returns the requested `?sheet=<tab>` (competitions, announcements, events) or the
 * default "Content" tab as RFC-4180 CSV in the exact columns `/api/content` parses.
 */
function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var requested = e && e.parameter && e.parameter.sheet ? String(e.parameter.sheet).trim() : '';
  var sheet =
    (requested && ss.getSheetByName(requested)) ||
    ss.getSheetByName('Content') ||
    getOrCreateSheet_(ss, 'Content', CONTENT_HEADERS);

  return ContentService.createTextOutput(sheetToCsv_(sheet)).setMimeType(
    ContentService.MimeType.CSV,
  );
}
