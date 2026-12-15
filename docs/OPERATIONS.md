# InteractUp Operations Guide — Edit the Site Without Code

This 1-page guide lets InteractUp's team update live competitions, announcements ("From the bulletin"), community events, and collect campus/company leads in Google Sheets — with **zero code changes** and **zero paid tools**.

---

## 1. Edit Live Site Content from a Google Sheet (`CONTENT_SHEET_CSV_URL`)

### Step A — Create one Google Sheet with 3 tabs

Create a new Google Sheet and name three tabs exactly:

1. **`competitions`** — columns: `name`, `tag`, `summary`, `href`, `start` _(optional ISO)_, `end` _(optional ISO)_
   - Example row: `InteractUp NEXUS National Hackathon` | `Hackathon` | `National innovation sprint...` | `https://unstop.com/...` | `2026-12-20T10:00:00Z` | `2026-12-20T18:00:00Z`
2. **`announcements`** — columns: `id`, `title`, `detail`, `href` _(optional https://)_, `date` _(optional)_
   - Example row: `ann-1` | `Weekend Fluency Batch Open` | `Register free for Saturday sessions across 45+ campuses.` | `https://chat.whatsapp.com/...` | `2026-12-15`
   - When this tab is empty, the **"From the bulletin"** strip hides automatically.
3. **`events`** — columns: `id`, `title`, `date`, `city` _(optional)_, `href` _(optional https://)_

> Invalid rows (e.g. missing title or non-`https://` links) are skipped safely without breaking the page; `/api/content` reports the dropped count in JSON.

### Step B — Publish to web as CSV

1. In Google Sheets, click **File → Share → Publish to web**.
2. Choose **Entire Document** and **Comma-separated values (.csv)**, then click **Publish**.
3. Copy the published `https://docs.google.com/spreadsheets/d/.../pub?output=csv` URL.

### Step C — Paste into Vercel

1. Open **Vercel → Project Settings → Environment Variables**.
2. Add `CONTENT_SHEET_CSV_URL` = _(your published CSV URL)_ for **Production** and **Preview**.
3. Redeploy once. From then on, edits in the Google Sheet appear on the live site within **5 minutes** (`s-maxage=300, stale-while-revalidate=86400`).
4. If the env var is unset or Google Sheets is unreachable, the site automatically serves its bundled fallback (`source: "bundled"`).

---

## 2. Collect Campus & Partner Enquiries in Google Sheets (`ENQUIRY_WEBHOOK_URL`)

1. Open a Google Sheet named **InteractUp Enquiries** with row 1 headers:
   `submittedAt | kind | name | email | org | city | trackId | message`
2. Click **Extensions → Apps Script**, paste:
   ```js
   function doPost(e) {
     const d = JSON.parse(e.postData.contents);
     SpreadsheetApp.getActiveSheet().appendRow([
       d.submittedAt,
       d.kind,
       d.name,
       d.email,
       d.org,
       d.city,
       d.trackId,
       d.message,
     ]);
     return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
       ContentService.MimeType.JSON,
     );
   }
   ```
3. Click **Deploy → New deployment → Web app** (_Execute as: Me_, _Who has access: Anyone_), copy the `/exec` URL, and save it in Vercel as `ENQUIRY_WEBHOOK_URL`.
4. Even without this webhook, every enquiry form always gives the visitor a prefilled **Send on WhatsApp** link so no lead is ever lost.

---

## 3. Optional AI Speaking Coach (`GEMINI_API_KEY`)

- Set `GEMINI_API_KEY` (server-only, never `VITE_`-prefixed) in Vercel to upgrade the 7-language Speak Booth from instant rule-based feedback to live Gemini 2.5 Flash coaching in the speaker's own language.

---

## 4. Check Live Integration Status (`/ops.html`)

- Visit **`/ops.html`** (read-only, `noindex`) at any time to verify ✓/✗ status for Sheet content (`/api/content`), enquiry webhook, Gemini coach, `CERT_SECRET`, PWA service worker, and last deploy time. Backed by `GET /api/health`, which returns booleans only and never exposes secret values.
