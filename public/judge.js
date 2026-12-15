/* Client progress state for /judge (<= 2 KB, zero dependencies, CSP-safe). */
(() => {
  const STORAGE_KEY = 'iu-judge-checklist';
  const TOTAL = 6;

  function loadChecked() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveChecked(set) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch {
      // Ignore storage errors in private browsing.
    }
  }

  function render(checked) {
    const count = Math.min(TOTAL, checked.size);
    const textEl = document.getElementById('jg-progress-text');
    const barEl = document.getElementById('jg-bar');
    if (textEl) textEl.textContent = `${String(count)} of ${String(TOTAL)} checked`;
    if (barEl) barEl.className = `jg-bar jg-p-${String(count)}`;

    document.querySelectorAll('[data-step]').forEach((card) => {
      const id = card.getAttribute('data-step') || '';
      const done = checked.has(id);
      card.classList.toggle('jg-card-done', done);
      const badge = card.querySelector('[data-badge]');
      if (badge) {
        badge.textContent = done ? 'Done ✓' : 'Pending';
        badge.classList.toggle('iu-status-done', done);
        badge.classList.toggle('iu-status-pending', !done);
      }
    });
  }

  const checked = loadChecked();
  const isDesktop = typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 64rem)').matches;

  document.querySelectorAll('[data-step-link]').forEach((link) => {
    if (isDesktop) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    }
    link.addEventListener('click', () => {
      const id = link.getAttribute('data-step-link');
      if (!id) return;
      checked.add(id);
      saveChecked(checked);
      render(checked);
    });
  });

  const resetBtn = document.getElementById('jg-reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      checked.clear();
      saveChecked(checked);
      render(checked);
    });
  }

  render(checked);
})();
