/**
 * @module components/ComfortPanel
 * Persistent accessibility & reading comfort controls ("Aa"): text size
 * (100/115/130%), high contrast, reduce motion, and dyslexia-friendly spacing,
 * applied via `data-*` attributes on `<html>` (zero inline styles, CSP-safe).
 */
import { useEffect, useState, type ReactElement } from 'react';

/** Supported text scale percentages. */
export type TextSize = '100' | '115' | '130';

/** Persisted comfort preferences. */
export interface ComfortPrefs {
  readonly textSize: TextSize;
  readonly highContrast: boolean;
  readonly reduceMotion: boolean;
  readonly readableSpacing: boolean;
}

const STORAGE_KEY = 'iu-comfort-prefs';
const DEFAULT_PREFS: ComfortPrefs = {
  textSize: '100',
  highContrast: false,
  reduceMotion: false,
  readableSpacing: false,
};

function loadPrefs(): ComfortPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<ComfortPrefs>;
    const size = parsed.textSize;
    return {
      textSize: size === '115' || size === '130' ? size : '100',
      highContrast: Boolean(parsed.highContrast),
      reduceMotion: Boolean(parsed.reduceMotion),
      readableSpacing: Boolean(parsed.readableSpacing),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function applyPrefs(prefs: ComfortPrefs): void {
  const root = document.documentElement;
  root.dataset['textSize'] = prefs.textSize;
  if (prefs.highContrast) root.dataset['contrast'] = 'high';
  else delete root.dataset['contrast'];
  if (prefs.reduceMotion) root.dataset['motion'] = 'reduce';
  else delete root.dataset['motion'];
  if (prefs.readableSpacing) root.dataset['spacing'] = 'readable';
  else delete root.dataset['spacing'];
}

function ToggleRow({
  label,
  checked,
  onToggle,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onToggle: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={checked ? 'comfort-switch comfort-switch-on' : 'comfort-switch'}
      onClick={onToggle}
    >
      <span>{label}</span>
      <span className="comfort-state">{checked ? 'On' : 'Off'}</span>
    </button>
  );
}

function SizePicker({
  value,
  onChange,
}: {
  readonly value: TextSize;
  readonly onChange: (sz: TextSize) => void;
}): ReactElement {
  return (
    <div className="comfort-group" role="group" aria-label="Text size">
      {(['100', '115', '130'] as const).map((sz) => (
        <button
          key={sz}
          type="button"
          className={value === sz ? 'comfort-size comfort-size-on' : 'comfort-size'}
          aria-pressed={value === sz}
          onClick={() => {
            onChange(sz);
          }}
        >
          {sz}%
        </button>
      ))}
    </div>
  );
}

const SWITCHES: readonly {
  readonly key: 'highContrast' | 'reduceMotion' | 'readableSpacing';
  readonly label: string;
}[] = [
  { key: 'highContrast', label: 'High contrast' },
  { key: 'reduceMotion', label: 'Reduce motion' },
  { key: 'readableSpacing', label: 'Readable spacing' },
];

function useEscKey(onClose: () => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
}

function ComfortToggles({
  prefs,
  setPrefs,
}: {
  readonly prefs: ComfortPrefs;
  readonly setPrefs: (next: ComfortPrefs) => void;
}): ReactElement {
  return (
    <>
      <SizePicker
        value={prefs.textSize}
        onChange={(textSize) => {
          setPrefs({ ...prefs, textSize });
        }}
      />
      {SWITCHES.map((sw) => (
        <ToggleRow
          key={sw.key}
          label={sw.label}
          checked={prefs[sw.key]}
          onToggle={() => {
            setPrefs({ ...prefs, [sw.key]: !prefs[sw.key] });
          }}
        />
      ))}
    </>
  );
}

interface ComfortDialogProps {
  readonly prefs: ComfortPrefs;
  readonly setPrefs: (next: ComfortPrefs) => void;
  readonly onClose: () => void;
}

function ComfortDialog({ prefs, setPrefs, onClose }: ComfortDialogProps): ReactElement {
  useEscKey(onClose);
  const reset = (): void => {
    setPrefs(DEFAULT_PREFS);
  };
  return (
    <div
      className="find-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="comfort-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="paper-card comfort-dialog">
        <div className="comfort-head">
          <h3 id="comfort-title">Reading &amp; comfort</h3>
          <button type="button" className="find-close" aria-label="Close comfort" onClick={onClose}>
            Esc
          </button>
        </div>
        <ComfortToggles prefs={prefs} setPrefs={setPrefs} />
        <button type="button" className="btn btn-secondary comfort-reset" onClick={reset}>
          Reset defaults
        </button>
      </div>
    </div>
  );
}

/**
 * Renders the "Aa" button that opens the persistent Accessibility & Comfort panel.
 * @returns The "Aa" trigger button and modal dialog.
 */
export function ComfortButton(): ReactElement {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<ComfortPrefs>(loadPrefs);

  useEffect(() => {
    applyPrefs(prefs);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  return (
    <>
      <button
        type="button"
        className="comfort-trigger"
        aria-label="Accessibility and reading comfort (Aa)"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
        }}
      >
        <span aria-hidden="true">Aa</span>
      </button>
      {open ? (
        <ComfortDialog
          prefs={prefs}
          setPrefs={setPrefs}
          onClose={() => {
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
