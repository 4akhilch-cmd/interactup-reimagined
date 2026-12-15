/**
 * @module components/AudienceLens
 * Interactive 4-door audience selector ("Who are you?"): compact 2x2 tile grid
 * on phone, 4-across row with hover lift on desktop, radio-group keyboard nav,
 * amber ring + check badge selection state, and section reordering maps.
 */
import { useRef, type KeyboardEvent, type ReactElement } from 'react';
import { AUDIENCE_LENS_HI } from '../content/i18n-extra';
import type { Audience } from '../content/programs';
import { AudienceIcon } from './AudienceIcons';
import { isReducedMotion } from './motionPrefs';
import { useUiLang } from './useUiLang';

/** Metadata for one audience door card. */
export interface AudienceDoor {
  readonly id: Audience;
  readonly label: string;
  readonly promise: string;
  readonly targetSection: string;
}

/** The four InteractUp visitor doors shown in `#lens`. */
export const AUDIENCE_DOORS: readonly AudienceDoor[] = [
  {
    id: 'student',
    label: 'Student',
    promise: 'Free speaking, coaching & national contests.',
    targetSection: 'booth',
  },
  {
    id: 'college',
    label: 'College',
    promise: 'Official chapters, live projects & delegations.',
    targetSection: 'colleges',
  },
  {
    id: 'company',
    label: 'Company',
    promise: 'Pan-India audits, research & campus outreach.',
    targetSection: 'partners',
  },
  {
    id: 'founder',
    label: 'Founder',
    promise: 'Prototype, pitch & connect with builders.',
    targetSection: 'founders',
  },
];

/** Default section order below `#lens` when no audience lens is selected. */
export const DEFAULT_SECTION_ORDER: readonly string[] = [
  'booth',
  'programmes',
  'circle',
  'competitions',
  'colleges',
  'partners',
  'founders',
];

/** Section ordering tailored for each audience lens (most relevant first). */
export const AUDIENCE_SECTION_ORDER: Readonly<Record<Audience, readonly string[]>> = {
  student: ['booth', 'programmes', 'circle', 'competitions', 'founders', 'colleges', 'partners'],
  college: ['colleges', 'programmes', 'competitions', 'partners', 'booth', 'circle', 'founders'],
  company: ['partners', 'programmes', 'colleges', 'competitions', 'founders', 'booth', 'circle'],
  founder: ['founders', 'competitions', 'circle', 'programmes', 'booth', 'partners', 'colleges'],
};

/** Props for {@link AudienceLens}. */
export interface AudienceLensProps {
  readonly audience: Audience | null;
  readonly onSelect: (next: Audience | null) => void;
}

function keyStep(key: string): number {
  if (key === 'ArrowRight' || key === 'ArrowDown') return 1;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return -1;
  return 0;
}

function scrollToTarget(sectionId: string): void {
  const target = document.getElementById(sectionId);
  if (!target || typeof target.scrollIntoView !== 'function') return;
  target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

interface DoorCardProps {
  readonly door: AudienceDoor;
  readonly active: boolean;
  readonly focusable: boolean;
  readonly setRef: (el: HTMLButtonElement | null) => void;
  readonly onChoose: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

function resolveDoorCopy(
  door: AudienceDoor,
  lang: 'en' | 'hi',
  active: boolean,
): { readonly label: string; readonly promise: string; readonly cue: string } {
  if (lang === 'hi') {
    const hiDoor = AUDIENCE_LENS_HI.doors[door.id];
    return {
      label: hiDoor.label,
      promise: hiDoor.promise,
      cue: active ? AUDIENCE_LENS_HI.cueActive : AUDIENCE_LENS_HI.cueIdle,
    };
  }
  return {
    label: door.label,
    promise: door.promise,
    cue: active ? 'Tailoring page →' : 'Tailor my page →',
  };
}

function DoorCard({
  door,
  active,
  focusable,
  setRef,
  onChoose,
  onKeyDown,
}: DoorCardProps): ReactElement {
  const { lang } = useUiLang();
  const copy = resolveDoorCopy(door, lang, active);
  return (
    <button
      ref={setRef}
      type="button"
      role="radio"
      aria-checked={active}
      tabIndex={focusable ? 0 : -1}
      className={active ? 'paper-card lens-door lens-door-active' : 'paper-card lens-door'}
      onClick={onChoose}
      onKeyDown={onKeyDown}
    >
      <div className="lens-door-head">
        <span className="lens-icon">
          <AudienceIcon audience={door.id} />
        </span>
        {active ? (
          <span className="lens-check" aria-hidden="true">
            ✓
          </span>
        ) : null}
      </div>
      <span className="lens-title">{copy.label}</span>
      <span className="lens-promise">{copy.promise}</span>
      <span className={active ? 'lens-cue lens-cue-active' : 'lens-cue'}>{copy.cue}</span>
    </button>
  );
}

function ResetRow({ onReset }: { readonly onReset: () => void }): ReactElement {
  const { lang } = useUiLang();
  return (
    <div className="lens-reset-row">
      <button type="button" className="btn btn-secondary" onClick={onReset}>
        {lang === 'hi' ? AUDIENCE_LENS_HI.resetLabel : 'Reset to default view'}
      </button>
    </div>
  );
}

function nextDoorIndex(index: number, key: string): number | null {
  const step = keyStep(key);
  if (step === 0) return null;
  return (index + step + AUDIENCE_DOORS.length) % AUDIENCE_DOORS.length;
}

function handleDoorKey(
  index: number,
  event: KeyboardEvent<HTMLButtonElement>,
  refs: readonly (HTMLButtonElement | null)[],
  choose: (door: AudienceDoor) => void,
): void {
  const nextIdx = nextDoorIndex(index, event.key);
  const nextDoor = nextIdx === null ? undefined : AUDIENCE_DOORS[nextIdx];
  if (nextIdx === null || !nextDoor) return;
  event.preventDefault();
  refs[nextIdx]?.focus();
  choose(nextDoor);
}

/**
 * Renders the `#lens` 4-door radio group allowing visitors to tailor the page.
 * @param props Active audience and selection callback.
 * @returns The audience lens grid.
 */
export function AudienceLens({ audience, onSelect }: AudienceLensProps): ReactElement {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const choose = (door: AudienceDoor): void => {
    onSelect(door.id);
    requestAnimationFrame(() => {
      scrollToTarget(door.targetSection);
    });
  };

  return (
    <div className="lens-wrap">
      <div className="lens-grid" role="radiogroup" aria-labelledby="lens-heading">
        {AUDIENCE_DOORS.map((door, idx) => (
          <DoorCard
            key={door.id}
            door={door}
            active={audience === door.id}
            focusable={audience === door.id || (audience === null && idx === 0)}
            setRef={(el) => {
              buttonRefs.current[idx] = el;
            }}
            onChoose={() => {
              choose(door);
            }}
            onKeyDown={(event) => {
              handleDoorKey(idx, event, buttonRefs.current, choose);
            }}
          />
        ))}
      </div>
      {audience ? (
        <ResetRow
          onReset={() => {
            onSelect(null);
          }}
        />
      ) : null}
    </div>
  );
}
