const range = document.getElementById('compare-range');
const stage = document.getElementById('compare-stage');
const pct = document.getElementById('compare-pct');

if (range instanceof HTMLInputElement && stage) {
  const sync = () => {
    const val = range.value;
    stage.style.setProperty('--split', `${val}%`);
    if (pct) pct.textContent = val;
  };
  sync();
  range.addEventListener('input', sync);
}

const printBtn = document.getElementById('cs-print-btn');
if (printBtn) {
  printBtn.addEventListener('click', () => {
    window.print();
  });
}
