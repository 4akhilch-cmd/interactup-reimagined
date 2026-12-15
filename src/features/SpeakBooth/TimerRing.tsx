/**
 * @module features/SpeakBooth/TimerRing
 * Circular 30-second countdown ring and live 24-bar marigold microphone
 * waveform on a poster-green panel (single level bar under reduced motion).
 */
import type { ReactElement } from 'react';
import { isReducedMotion } from '../../components/motionPrefs';

/** Props for {@link TimerRing}. */
export interface TimerRingProps {
  readonly secondsLeft: number;
  readonly totalSeconds: number;
  readonly micLevels: readonly number[];
}

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const BAR_COUNT = 24;

function resampleLevels(levels: readonly number[], count: number): readonly number[] {
  if (levels.length === 0) return Array.from({ length: count }, () => 0.14);
  if (levels.length === count) return levels;
  return Array.from({ length: count }, (_, idx) => {
    const pos = (idx / Math.max(1, count - 1)) * (levels.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(levels.length - 1, Math.ceil(pos));
    const frac = pos - lo;
    const val = (levels[lo] ?? 0.14) * (1 - frac) + (levels[hi] ?? 0.14) * frac;
    return Math.max(0.12, Math.min(1, val));
  });
}

function MicMeter({ micLevels }: { readonly micLevels: readonly number[] }): ReactElement {
  if (isReducedMotion()) {
    const avg =
      micLevels.length > 0 ? micLevels.reduce((sum, n) => sum + n, 0) / micLevels.length : 0.2;
    return (
      <div className="sb-meter sb-meter-reduced" aria-hidden="true">
        <span
          className="sb-meter-single"
          ref={(el) => {
            if (el) el.style.setProperty('--level', Math.max(0.12, Math.min(1, avg)).toFixed(2));
          }}
        />
      </div>
    );
  }

  const bars = resampleLevels(micLevels, BAR_COUNT);
  return (
    <div className="sb-meter" aria-hidden="true">
      {bars.map((level, index) => (
        <span
          key={index}
          className="sb-meter-bar"
          ref={(el) => {
            if (el) el.style.setProperty('--level', level.toFixed(2));
          }}
        />
      ))}
    </div>
  );
}

function timerAnnouncement(secondsLeft: number, totalSeconds: number): string {
  if (secondsLeft === totalSeconds && totalSeconds > 0) {
    return `Recording started. ${String(totalSeconds)} seconds remaining.`;
  }
  if (secondsLeft === 10) return '10 seconds remaining.';
  if (secondsLeft === 0) return 'Time is up.';
  return '';
}

/**
 * Renders an SVG progress ring, polite milestone announcer, and 24-bar marigold waveform.
 * @param props Remaining seconds, total duration and normalised bar levels.
 * @returns The timer ring and mic visualiser.
 */
export function TimerRing({ secondsLeft, totalSeconds, micLevels }: TimerRingProps): ReactElement {
  const ratio = Math.max(0, Math.min(1, secondsLeft / Math.max(1, totalSeconds)));
  const dashOffset = CIRCUMFERENCE * (1 - ratio);
  const milestone = timerAnnouncement(secondsLeft, totalSeconds);

  return (
    <>
      <div
        className="sb-timer-wrap"
        role="timer"
        aria-live="off"
        aria-label={`${String(secondsLeft)} seconds remaining`}
      >
        <svg className="sb-timer-svg" viewBox="0 0 128 128" aria-hidden="true">
          <circle className="sb-timer-track" cx="64" cy="64" r={RADIUS} />
          <circle
            className="sb-timer-progress"
            cx="64"
            cy="64"
            r={RADIUS}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="sb-timer-label">
          <span className="sb-timer-sec">{secondsLeft}</span>
          <span className="sb-timer-unit">sec left</span>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {milestone}
      </p>
      <MicMeter micLevels={micLevels} />
    </>
  );
}
