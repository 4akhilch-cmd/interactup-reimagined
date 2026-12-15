/* Read-only status loader + "This device" local enquiry log for /ops.html (CSP-safe). */
const LOCAL_KEY = 'iu-local-enquiries';
export const UNDO_DELAY_MS = 5000;

function readLocalEnquiries() {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

/**
 * Renders the "This device" local enquiry list with a 5-second undoable Clear action.
 * @param {HTMLElement | null} container - Target container element.
 * @param {boolean} webhookConnected - Whether the Sheet webhook is configured.
 * @returns {void}
 */
function renderLocalEnquiriesPanel(container, webhookConnected) {
  if (!container) return;
  container.replaceChildren();

  if (webhookConnected) {
    const p = document.createElement('p');
    p.className = 'ops-local-title';
    p.textContent = 'Connected — rows go to your Sheet';
    container.appendChild(p);
    return;
  }

  const head = document.createElement('div');
  head.className = 'ops-local-head';
  const title = document.createElement('h2');
  title.className = 'ops-local-title';
  title.textContent = 'This device';
  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'ops-clear-btn';
  clearBtn.textContent = 'Clear';
  head.append(title, clearBtn);

  const note = document.createElement('p');
  note.className = 'ops-local-note';
  note.textContent = 'Only on this device. Connect the Sheet to collect from everyone.';
  container.append(head, note);

  const entries = readLocalEnquiries();
  if (entries.length === 0) {
    clearBtn.disabled = true;
    const empty = document.createElement('p');
    empty.className = 'ops-local-msg';
    empty.textContent =
      'No enquiries submitted from this browser yet. Submit a Campus Enquiry or Project Brief to see it appear here.';
    container.appendChild(empty);
    return;
  }

  const ul = document.createElement('ul');
  ul.className = 'ops-local-list';
  for (const item of entries) {
    const li = document.createElement('li');
    li.className = 'ops-local-item';
    const meta = document.createElement('div');
    meta.className = 'ops-local-meta';
    const kind = document.createElement('strong');
    kind.textContent = [item.type, item.org || item.name, item.city].filter(Boolean).join(' · ');
    const time = document.createElement('span');
    time.textContent = String(item.time || '');
    meta.append(kind, time);

    const msg = document.createElement('p');
    msg.className = 'ops-local-msg';
    msg.textContent = [item.name, item.trackId, item.message].filter(Boolean).join(' — ');
    li.append(meta, msg);
    ul.appendChild(li);
  }
  container.appendChild(ul);

  let pendingTimer = null;
  clearBtn.addEventListener('click', () => {
    if (pendingTimer !== null) return;
    clearBtn.disabled = true;
    ul.classList.add('ops-local-list-collapsing');
    ul.setAttribute('aria-hidden', 'true');

    const toast = document.createElement('div');
    toast.className = 'ops-undo-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    const text = document.createElement('span');
    text.textContent = 'Enquiries cleared · ';
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'ops-undo-btn';
    undoBtn.textContent = 'Undo';
    toast.append(text, undoBtn);
    container.appendChild(toast);

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        toast.classList.add('ops-undo-toast-visible');
      });
    } else {
      toast.classList.add('ops-undo-toast-visible');
    }

    undoBtn.addEventListener('click', () => {
      if (pendingTimer !== null) {
        window.clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      toast.remove();
      ul.classList.remove('ops-local-list-collapsing');
      ul.removeAttribute('aria-hidden');
      clearBtn.disabled = false;
    });

    pendingTimer = window.setTimeout(() => {
      pendingTimer = null;
      try {
        window.localStorage.removeItem(LOCAL_KEY);
      } catch {
        // ignore storage errors
      }
      renderLocalEnquiriesPanel(container, false);
    }, UNDO_DELAY_MS);
  });
}

async function loadOpsStatus() {
  const listEl = document.getElementById('ops-list');
  const deployEl = document.getElementById('ops-deploy');
  const localEl = document.getElementById('ops-local');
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
    {
      label: 'Google Sheet content (CONTENT_SHEET_CSV_URL)',
      ok: Boolean(c.contentSheet) || contentSource === 'sheet',
    },
    { label: 'Enquiry inbox webhook (ENQUIRY_WEBHOOK_URL)', ok: Boolean(c.enquiryWebhook) },
    { label: 'Gemini AI speaking coach (GEMINI_API_KEY)', ok: Boolean(c.geminiCoach) },
    { label: 'Practice Scorecard signing key (CERT_SECRET)', ok: Boolean(c.certSecret) },
    { label: 'PWA offline service worker', ok: swActive },
  ];

  listEl.replaceChildren();
  for (const row of rows) {
    const li = document.createElement('li');
    li.className = 'ops-row';
    const name = document.createElement('span');
    name.textContent = row.label;
    const badge = document.createElement('span');
    badge.className = row.ok ? 'ops-badge ops-ok' : 'ops-badge ops-off';
    badge.textContent = row.ok ? 'Connected' : 'Not connected';
    li.append(name, badge);
    listEl.appendChild(li);
  }
  deployEl.textContent = `Last deploy: ${String(health.deployedAt || 'local')}`;
  renderLocalEnquiriesPanel(localEl, Boolean(c.enquiryWebhook));
}

export { renderLocalEnquiriesPanel };

void loadOpsStatus();
