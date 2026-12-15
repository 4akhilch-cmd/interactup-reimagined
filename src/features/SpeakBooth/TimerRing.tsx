/**
 * @module features/SpeakBooth/TimerRing
 * Circular 30-second countdown ring and live microphone level bars.
 */
import type { ReactElement } from 'react';

/** Props for {@link TimerRing}. */
export interface TimerRingProps {
  readonly secondsLeft: number;
  readonly totalSeconds: number;
  readonly micLevels: readonly number[];
}

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Renders 8 live audio level bars driven by CSS custom properties. */
function MicMeter({ micLevels }: { readonly micLevels: readonly number[] }): ReactElement {
  return (
    <div className="sb-meter" aria-hidden="true">
      {micLevels.map((level, index) => (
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

/**
 * Renders an SVG progress ring and 8 live audio level bars.
 * @param props - Remaining seconds, total duration and normalised bar levels.
 * @returns The timer ring and mic visualiser.
 */
export function TimerRing({ secondsLeft, totalSeconds, micLevels }: TimerRingProps): ReactElement {
  const ratio = Math.max(0, Math.min(1, secondsLeft / Math.max(1, totalSeconds)));
  const dashOffset = CIRCUMFERENCE * (1 - ratio);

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
      <MicMeter micLevels={micLevels} />
    </>
  );
}
