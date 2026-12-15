/**
 * @module components/AudienceLens
 * Compact single-row audience filter pills ("Who are you?"): defaults to Student
 * with zero blocking choice, radio-group keyboard nav, and section reordering maps.
 */
import { useRef, type KeyboardEvent, type ReactElement, type RefObject } from 'react';
import { AUDIENCE_LENS_HI } from '../content/i18n-extra';
import type { Audience } from '../content/programs';
import { isReducedMotion } from './motionPrefs';
import { useUiLang } from './useUiLang';

/** Metadata for one audience lens pill. */
export interface AudienceDoor {
  readonly id: Audience;
  readonly label: string;
  readonly promise: string;
  readonly targetSection: string;
}

/** The four InteractUp visitor lenses shown under the hero. */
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
    targetSection: 'competitions',
  },
];

/** Default inline section order (Student applied by default). */
export const DEFAULT_SECTION_ORDER: readonly string[] = [
  'booth',
  'programmes',
  'competitions',
  'colleges',
  'partners',
];

/** Section ordering tailored for each audience lens (most relevant first). */
export const AUDIENCE_SECTION_ORDER: Readonly<Record<Audience, readonly string[]>> = {
  student: ['booth', 'programmes', 'competitions', 'colleges', 'partners'],
  college: ['colleges', 'programmes', 'competitions', 'partners', 'booth'],
  company: ['partners', 'programmes', 'colleges', 'competitions', 'booth'],
  founder: ['competitions', 'programmes', 'booth', 'partners', 'colleges'],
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

function handleDoorKey(
  index: number,
  event: KeyboardEvent<HTMLButtonElement>,
  refs: readonly (HTMLButtonElement | null)[],
  choose: (door: AudienceDoor) => void,
): void {
  const step = keyStep(event.key);
  if (step === 0) return;
  const nextIdx = (index + step + AUDIENCE_DOORS.length) % AUDIENCE_DOORS.length;
  const nextDoor = AUDIENCE_DOORS[nextIdx];
  if (!nextDoor) return;
  event.preventDefault();
  refs[nextIdx]?.focus();
  choose(nextDoor);
}

function resolvePromise(door: AudienceDoor | undefined, lang: 'en' | 'hi'): string {
  if (!door) return '';
  return lang === 'hi' ? AUDIENCE_LENS_HI.doors[door.id].promise : door.promise;
}

function LensPillGroup({
  activeAudience,
  lang,
  buttonRefs,
  onChoose,
}: {
  readonly activeAudience: Audience;
  readonly lang: 'en' | 'hi';
  readonly buttonRefs: RefObject<(HTMLButtonElement | null)[]>;
  readonly onChoose: (door: AudienceDoor) => void;
}): ReactElement {
  return (
    <div className="lens-pills" role="radiogroup" aria-labelledby="lens-heading">
      {AUDIENCE_DOORS.map((door, idx) => {
        const active = activeAudience === door.id;
        return (
          <button
            key={door.id}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            className={active ? 'lens-pill lens-pill-active' : 'lens-pill'}
            onClick={() => {
              onChoose(door);
            }}
            onKeyDown={(event) => {
              handleDoorKey(idx, event, buttonRefs.current, onChoose);
            }}
          >
            {lang === 'hi' ? AUDIENCE_LENS_HI.doors[door.id].label : door.label}
          </button>
        );
      })}
    </div>
  );
}

function ResetAudienceLink({
  lang,
  onReset,
}: {
  readonly lang: 'en' | 'hi';
  readonly onReset: () => void;
}): ReactElement {
  return (
    <button type="button" className="link-underlined lens-reset-link" onClick={onReset}>
      {lang === 'hi' ? AUDIENCE_LENS_HI.resetLabel : 'Reset to default view'}
    </button>
  );
}

/**
 * Renders the compact single-row `#lens` audience filter pills (Student active by default).
 * @param props Active audience and selection callback.
 * @returns The audience lens pill bar.
 */
export function AudienceLens({ audience, onSelect }: AudienceLensProps): ReactElement {
  const { lang } = useUiLang();
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeAudience: Audience = audience ?? 'student';
  const activeDoor = AUDIENCE_DOORS.find((d) => d.id === activeAudience) ?? AUDIENCE_DOORS[0];

  const choose = (door: AudienceDoor): void => {
    onSelect(door.id);
    if (door.id === 'founder') {
      window.dispatchEvent(new CustomEvent('iu:open-disclosure', { detail: 'founders' }));
    }
    requestAnimationFrame(() => {
      scrollToTarget(door.targetSection);
    });
  };

  return (
    <div className="lens-wrap">
      <div className="lens-bar">
        <span id="lens-heading" className="lens-label">
          {lang === 'hi' ? 'आप कौन हैं?' : 'Who are you?'}
        </span>
        <LensPillGroup
          activeAudience={activeAudience}
          lang={lang}
          buttonRefs={buttonRefs}
          onChoose={choose}
        />
        {audience !== null && audience !== 'student' ? (
          <ResetAudienceLink
            lang={lang}
            onReset={() => {
              onSelect(null);
            }}
          />
        ) : null}
      </div>
      <p className="lens-active-promise">{resolvePromise(activeDoor, lang)}</p>
    </div>
  );
}
