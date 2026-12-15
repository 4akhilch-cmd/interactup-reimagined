# Deploying InteractUp (Zero-Infra or Full Backend)

The InteractUp redesign runs **with zero environment variables set** — every feature works out of the box with deterministic rule-based Speak Booth coaching and prefilled WhatsApp (`wa.me/918383848516`) enquiry flows. Adding optional environment variables unlocks Gemini AI speaking coaching and automatic Google Sheets enquiry logging.

## 1. Environment Variables (Vercel Project Settings)

| Variable              | Required? | Purpose                                                                                     | When Missing                                                                                                                                                            |
| --------------------- | --------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY`      | Optional  | Enables AI speaking feedback in `POST /api/coach` (`gemini-2.5-flash`, `v1beta`, free tier) | `POST /api/coach` returns `{ ok: true, source: "rules" }` using the deterministic scorer; the Speak Booth result card shows **Quick feedback** instead of **AI coach**. |
| `ENQUIRY_WEBHOOK_URL` | Optional  | Google Apps Script Web App URL receiving JSON POSTs from `POST /api/enquiry`                | `POST /api/enquiry` returns `{ ok: true, delivered: false, whatsapp }` and the UI shows **Send on WhatsApp to finish** with the prefilled link.                         |

> Never commit API keys or webhook URLs to git. Set them only in Vercel → Project → Settings → Environment Variables.

## 2. Turning On AI Speaking Coach (Free Gemini Key)

1. Create a free Gemini API key in Google AI Studio.
2. In Vercel, add `GEMINI_API_KEY` (Production + Preview).
3. Redeploy. `POST /api/coach` sends only the plain-text topic, transcript (≤ 2,000 chars), duration, and speech metrics (no IP, no user ID) with an 8-second timeout and falls back to **Quick feedback** on quota limits or errors.

## 3. Zero-Infrastructure Google Sheets Enquiry Inbox (15-line Apps Script)

1. Create a Google Sheet with columns: `Timestamp | Kind | Name | Email | Org | City | Track | Message`.
2. Open **Extensions → Apps Script**, paste the 15-line script below, and click **Deploy → New deployment → Web app** (_Execute as: Me_, _Who has access: Anyone_).
3. Copy the Web App URL into `ENQUIRY_WEBHOOK_URL` in Vercel.

```javascript
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    data.submittedAt || new Date().toISOString(),
    data.kind || '',
    data.name || '',
    data.email || '',
    data.org || '',
    data.city || '',
    data.trackId || '',
    data.message || '',
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
    ContentService.MimeType.JSON,
  );
}
```

## 4. API Endpoints Overview

| Route             | Method | Rate Limit & Validation              | Purpose                                                               |
| ----------------- | ------ | ------------------------------------ | --------------------------------------------------------------------- |
| `/api/health`     | `GET`  | Per-IP sliding window                | Liveness check (`{ ok: true }`)                                       |
| `/api/coach`      | `POST` | 8 KB body cap, Zod, per-IP           | Gemini 2.5 Flash speaking coach with deterministic rules fallback     |
| `/api/enquiry`    | `POST` | 8 KB body cap, Zod, honeypot, per-IP | Unified 4-audience inbox (Sheets webhook + guaranteed `wa.me` link)   |
| `/api/card`       | `GET`  | Zod-clamped query params, per-IP     | 1200×630 Paper + Poster shareable Speak Booth score card SVG          |
| `/api/events.ics` | `GET`  | Per-IP sliding window                | RFC 5545 iCalendar feed of dated competitions (undated items skipped) |
