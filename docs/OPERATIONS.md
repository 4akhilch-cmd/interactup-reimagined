# InteractUp Operations Guide — Edit the Site Without Code

This 1-page guide lets InteractUp's team update live competitions, announcements ("From the bulletin"), community events, and collect campus/company leads in Google Sheets — with **zero code changes** and **zero paid tools**.

---

## Connect your Google Sheet in 10 minutes

Use the ready-made script in `ops/google-apps-script.gs` to connect both your live content feed and your enquiry inbox from a single Google Sheet:

1. Create a new Google Sheet in your team's Google Drive and name it **InteractUp Ops**.
2. Create an **`Enquiries`** tab (Row 1 headers: `submittedAt`, `type`, `name`, `email`, `org`, `city`, `trackId`, `message`, `userAgent`) and a **`Content`** tab (or separate `competitions`, `announcements`, and `events` tabs using the columns listed below).
3. In the top menu bar of the Sheet, open **Extensions → Apps Script**.
4. Delete any placeholder `myFunction` code in the editor and paste the full contents of `ops/google-apps-script.gs`, then press **Save**.
5. In the top-right corner of Apps Script, choose **Deploy → New deployment**, select type **Web app**, set **Execute as** to **Me**, and set **Who has access** to **Anyone**. Click **Deploy** and approve the Google permission prompt.
6. Copy the generated Web app URL (it ends in `/exec`).
7. Open your Vercel project → **Settings → Environment Variables** and add these two variables (for **Production** and **Preview**):
   - **`ENQUIRY_WEBHOOK_URL`** — paste your `/exec` Web app URL (receives `POST /api/enquiry` submissions from campus, partner brief, and member forms and appends rows to `Enquiries`).
   - **`CONTENT_SHEET_CSV_URL`** — paste the same `/exec` Web app URL (or your Sheet's published CSV link; serves `GET /api/content` as CSV).
8. Trigger one redeploy in Vercel.
9. Open **`/ops.html`** on your live site and confirm both rows show **Connected** (backed by boolean-only `GET /api/health`).
10. Submit one test campus enquiry or partner brief: confirm the row appears in the `Enquiries` tab and that the form still offers **Chat now on WhatsApp** as a secondary option.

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
