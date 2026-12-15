/* Read-only status loader for /ops.html (CSP-safe external module). */
async function loadOpsStatus() {
  const listEl = document.getElementById('ops-list');
  const deployEl = document.getElementById('ops-deploy');
  if (!listEl || !deployEl) return;

  let health = { ok: false, checks: {}, deployedAt: 'unknown' };
  let contentSource = 'bundled';
  try {
    const [hRes, cRes] = await Promise.all([fetch('/api/health'), fetch('/api/content')]);
    if (hRes.ok) health = await hRes.json();
    if (cRes.ok) {
      const cJson = await cRes.json();
      contentSource = cJson.source || 'bundled';
    }
  } catch {
    // Keep offline defaults
  }

  const swActive = Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller);
  const c = health.checks || {};
  const rows = [
    { label: 'Sheet content connected (/api/content)', ok: contentSource === 'sheet' },
    { label: 'Enquiry webhook configured (ENQUIRY_WEBHOOK_URL)', ok: Boolean(c.enquiryWebhook) },
    { label: 'Gemini AI coach configured (GEMINI_API_KEY)', ok: Boolean(c.geminiCoach) },
    { label: 'Certificate secret set (CERT_SECRET)', ok: Boolean(c.certSecret) },
    { label: 'PWA service worker active', ok: swActive },
  ];

  listEl.replaceChildren();
  for (const row of rows) {
    const li = document.createElement('li');
    li.className = 'ops-row';
    const name = document.createElement('span');
    name.textContent = row.label;
    const badge = document.createElement('span');
    badge.className = row.ok ? 'ops-badge ops-ok' : 'ops-badge ops-off';
    badge.textContent = row.ok ? '✓ Active' : '✗ Fallback';
    li.append(name, badge);
    listEl.appendChild(li);
  }
  deployEl.textContent = `Last deploy: ${String(health.deployedAt || 'local')}`;
}

void loadOpsStatus();
