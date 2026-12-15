/**
 * @module components/StatsTicker
 * Poster Band #1: full-bleed deep-green halftone band displaying `STATS`
 * (6,000+ / 45+ / 120+ / 13) in huge marigold Anton numerals counting up once
 * on view, followed by a slow single-line Anton uppercase marquee of all 13
 * programme names separated by a marigold `✦` (static wrapped under reduced motion).
 */
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { STATS, type Stat } from '../content/impact';
import { PROGRAMS } from '../content/programs';
import { isReducedMotion } from './motionPrefs';

const COUNT_MS = 850;
const PROGRAM_NAMES = PROGRAMS.map((p) => p.name);

function animateOnce(onStep: (vals: readonly number[]) => void): () => void {
  const start = performance.now();
  let rafId = 0;
  const tick = (now: number): void => {
    const t = Math.min(1, (now - start) / COUNT_MS);
    const eased = 1 - (1 - t) ** 3;
    onStep(STATS.map((s) => Math.round(s.value * eased)));
    if (t < 1) rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(rafId);
  };
}

function useCountOnView(
  bandRef: RefObject<HTMLDivElement | null>,
  onStep: (vals: readonly number[]) => void,
): void {
  useEffect(() => {
    if (isReducedMotion()) return;
    if (typeof IntersectionObserver === 'undefined') return animateOnce(onStep);
    const node = bandRef.current;
    if (!node) return;
    let stop: (() => void) | undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          stop = animateOnce(onStep);
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(node);
    return () => {
      obs.disconnect();
      stop?.();
    };
  }, [bandRef, onStep]);
}

function PosterStatItem({
  stat,
  value,
}: {
  readonly stat: Stat;
  readonly value: number;
}): ReactElement {
  return (
    <li className="poster-stat-item">
      <span className="poster-stat-num">
        {value.toLocaleString('en-IN')}
        {stat.suffix}
      </span>
      <span className="poster-stat-label">{stat.label}</span>
    </li>
  );
}

function ProgramMarqueeGroup({ hidden }: { readonly hidden: boolean }): ReactElement {
  return (
    <ul className="poster-marquee-group" aria-hidden={hidden || undefined}>
      {PROGRAM_NAMES.map((name) => (
        <li key={name} className="poster-marquee-item">
          <span>{name}</span>
          <span className="poster-marquee-star" aria-hidden="true">
            ✦
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Renders Poster Band #1 with marigold Anton numerals and the 13-programme marquee.
 * @returns The full-bleed stats poster band.
 */
export function StatsTicker(): ReactElement {
  const bandRef = useRef<HTMLDivElement>(null);
  const [counts, setCounts] = useState<readonly number[]>(() =>
    isReducedMotion() ? STATS.map((s) => s.value) : STATS.map(() => 0),
  );
  useCountOnView(bandRef, setCounts);

  return (
    <div
      ref={bandRef}
      className="poster-band poster-stats-band"
      role="region"
      aria-label="InteractUp community reach"
    >
      <div className="container">
        <ul className="poster-stats-grid">
          {STATS.map((stat, idx) => (
            <PosterStatItem key={stat.label} stat={stat} value={counts[idx] ?? stat.value} />
          ))}
        </ul>
      </div>
      <div className="poster-marquee" aria-label="All 13 InteractUp programmes" tabIndex={0}>
        <div className="poster-marquee-track">
          <ProgramMarqueeGroup hidden={false} />
          <ProgramMarqueeGroup hidden />
        </div>
      </div>
    </div>
  );
}
