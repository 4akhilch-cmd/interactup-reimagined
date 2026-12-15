/**
 * @module features/SpeakBooth/StageLadder
 * Renders the 30-day local-only Speak Booth practice ladder (30 cells),
 * current streak, personal best, and 3 / 7 / 14 / 30-day milestone rungs.
 */
import type { ReactElement } from 'react';
import { LADDER_RUNGS, type StageLadderSnapshot } from '../../core/stage-ladder';

/** Props for {@link StageLadder}. */
export interface StageLadderProps {
  readonly ladder: StageLadderSnapshot;
}

function RungList({ streak }: { readonly streak: number }): ReactElement {
  return (
    <div className="sb-rungs" aria-label="Streak milestones">
      {LADDER_RUNGS.map((rung) => (
        <span
          key={rung.days}
          className={streak >= rung.days ? 'sb-rung sb-rung-reached' : 'sb-rung'}
        >
          {rung.label}
        </span>
      ))}
    </div>
  );
}

/** Displays the 30-day Stage Ladder retention grid using Paper + Poster tokens. */
export function StageLadder({ ladder }: StageLadderProps): ReactElement {
  return (
    <div className="sb-ladder" aria-label="30-day Stage Ladder">
      <div className="sb-ladder-head">
        <div>
          <p className="sb-coach-label">30-day Stage Ladder</p>
          <p className="sb-ladder-stats">
            <strong>{ladder.streak}-day</strong> streak · Personal best{' '}
            <strong>{ladder.personalBest}/100</strong>
          </p>
        </div>
        <RungList streak={ladder.streak} />
      </div>
      <div
        className="sb-ladder-grid"
        role="img"
        aria-label={`${String(ladder.streak)} day streak across 30 days`}
      >
        {ladder.days.map((cell) => (
          <span
            key={cell.date}
            className={cell.active ? 'sb-ladder-cell sb-ladder-cell-on' : 'sb-ladder-cell'}
            title={
              cell.active
                ? `${cell.date}: best ${String(cell.bestScore)}/100`
                : `${cell.date}: not spoken yet`
            }
          />
        ))}
      </div>
    </div>
  );
}
