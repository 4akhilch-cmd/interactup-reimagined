/**
 * @module features/SpeakBooth/ModeTabs
 * Accessible tablist switching between Solo 30 s, Debate Duo, and Mock Interview.
 */
import type { ReactElement } from 'react';

/** Practice mode inside Speak Booth. */
export type BoothMode = 'solo' | 'debate' | 'interview';

const BOOTH_MODES: readonly { readonly id: BoothMode; readonly label: string }[] = [
  { id: 'solo', label: 'Solo 30 s' },
  { id: 'debate', label: 'Debate Duo' },
  { id: 'interview', label: 'Mock Interview' },
];

/** Renders the Speak Booth practice mode tablist with Left/Right arrow navigation. */
export function ModeTabs(p: {
  readonly mode: BoothMode;
  readonly onChange: (next: BoothMode) => void;
}): ReactElement {
  const onKey = (idx: number, key: string): void => {
    if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
    const step = key === 'ArrowRight' ? 1 : -1;
    const next = BOOTH_MODES[(idx + step + BOOTH_MODES.length) % BOOTH_MODES.length];
    if (next) p.onChange(next.id);
  };
  return (
    <div className="sb-mode-tabs" role="tablist" aria-label="Speak Booth practice modes">
      {BOOTH_MODES.map((m, idx) => (
        <button
          key={m.id}
          id={`sb-tab-${m.id}`}
          type="button"
          role="tab"
          aria-selected={p.mode === m.id}
          aria-controls="sb-tabpanel"
          tabIndex={p.mode === m.id ? 0 : -1}
          className={p.mode === m.id ? 'sb-lang-btn sb-lang-btn-active' : 'sb-lang-btn'}
          onClick={() => {
            p.onChange(m.id);
          }}
          onKeyDown={(e) => {
            onKey(idx, e.key);
          }}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
