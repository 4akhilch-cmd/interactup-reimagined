/**
 * @module components/StatsTicker
 * Poster Band #1: full-bleed deep-green halftone band displaying `STATS`
 * (6,000+ / 45+ / 120+ / 13) in marigold Anton numerals (static at first paint
 * for zero main-thread TBT), followed by the single-line 13-programme marquee.
 */
import type { ReactElement } from 'react';
import { STATS, type Stat } from '../content/impact';
import { PROGRAMS } from '../content/programs';

const PROGRAM_NAMES = PROGRAMS.map((p) => p.name);

function PosterStatItem({ stat }: { readonly stat: Stat }): ReactElement {
  return (
    <li className="poster-stat-item">
      <span className="poster-stat-num">
        {stat.value.toLocaleString('en-IN')}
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
  return (
    <div
      className="poster-band poster-stats-band"
      role="region"
      aria-label="InteractUp community reach"
    >
      <div className="container">
        <ul className="poster-stats-grid">
          {STATS.map((stat) => (
            <PosterStatItem key={stat.label} stat={stat} />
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
