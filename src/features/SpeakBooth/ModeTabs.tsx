/**
 * @module features/SpeakBooth/ModeTabs
 * Accessible tablist switching between Solo 30 s, Debate Duo, and Mock Interview.
 */
import { useRef, type ReactElement } from 'react';
import { SlidingIndicator } from '../../components/SlidingIndicator';

/** Practice mode inside Speak Booth. */
export type BoothMode = 'solo' | 'debate' | 'interview';

interface ModeOption {
  readonly id: BoothMode;
  readonly label: string;
}

const BOOTH_MODES: readonly ModeOption[] = [
  { id: 'solo', label: 'Solo 30 s' },
  { id: 'debate', label: 'Debate Duo' },
  { id: 'interview', label: 'Mock Interview' },
];

function handleTabKey(idx: number, key: string, onChange: (next: BoothMode) => void): void {
  if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
  const step = key === 'ArrowRight' ? 1 : -1;
  const next = BOOTH_MODES[(idx + step + BOOTH_MODES.length) % BOOTH_MODES.length];
  if (next) onChange(next.id);
}

function ModeTabButton({
  option,
  idx,
  active,
  onChange,
}: {
  readonly option: ModeOption;
  readonly idx: number;
  readonly active: boolean;
  readonly onChange: (next: BoothMode) => void;
}): ReactElement {
  return (
    <button
      id={`sb-tab-${option.id}`}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls="sb-tabpanel"
      tabIndex={active ? 0 : -1}
      className={active ? 'sb-lang-btn sb-lang-btn-active' : 'sb-lang-btn'}
      onClick={() => {
        onChange(option.id);
      }}
      onKeyDown={(e) => {
        handleTabKey(idx, e.key, onChange);
      }}
    >
      {option.label}
    </button>
  );
}

/** Renders the Speak Booth practice mode tablist with Left/Right arrow navigation. */
export function ModeTabs(p: {
  readonly mode: BoothMode;
  readonly onChange: (next: BoothMode) => void;
}): ReactElement {
  const tabsRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={tabsRef}
      className="sb-mode-tabs sliding-indicator-host"
      role="tablist"
      aria-label="Speak Booth practice modes"
    >
      {BOOTH_MODES.map((option, idx) => (
        <ModeTabButton
          key={option.id}
          option={option}
          idx={idx}
          active={p.mode === option.id}
          onChange={p.onChange}
        />
      ))}
      <SlidingIndicator
        containerRef={tabsRef}
        activeSelector="[role='tab'][aria-selected='true']"
        dep={p.mode}
        inverse
      />
    </div>
  );
}
