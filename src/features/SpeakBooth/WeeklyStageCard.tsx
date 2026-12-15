/**
 * @module features/SpeakBooth/WeeklyStageCard
 * Poster card above the Speak Booth presenting the shared ISO-week topic,
 * a live countdown to Sunday 23:59 IST, and a one-tap "Take this week's stage" CTA.
 */
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import type { SpeakTopic } from '../../core/topics';
import { formatWeeklyCountdown, msUntilSundayEndIst, weekTopic } from '../../core/weekly-stage';

/** Props for {@link WeeklyStageCard}. */
export interface WeeklyStageCardProps {
  readonly activeWeek: number | null;
  readonly onTakeStage: (topic: SpeakTopic, weekNumber: number) => void;
}

/**
 * Renders the Paper + Poster weekly ritual card above the Speak Booth.
 * @param props Active weekly stage state and selection callback.
 * @returns The weekly stage poster card.
 */
export function WeeklyStageCard({ activeWeek, onTakeStage }: WeeklyStageCardProps): ReactElement {
  const weekly = useMemo(() => weekTopic(), []);
  const [countdown, setCountdown] = useState(() => formatWeeklyCountdown(msUntilSundayEndIst()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(formatWeeklyCountdown(msUntilSundayEndIst()));
    }, 30_000);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  const isActive = activeWeek === weekly.weekNumber;

  return (
    <aside className="sb-weekly-card" aria-label="This week's stage">
      <div className="sb-weekly-top">
        <span className="sb-weekly-kicker">This week&apos;s stage · {weekly.label}</span>
        <span className="sb-weekly-timer" aria-label={`Closes Sunday 23:59 IST in ${countdown}`}>
          Ends Sun 23:59 IST · {countdown}
        </span>
      </div>
      <p className="sb-weekly-prompt">&ldquo;{weekly.topic.prompt}&rdquo;</p>
      <div className="sb-weekly-foot">
        <span className="sb-weekly-cat">{weekly.topic.category} · Shared prompt across India</span>
        <button
          type="button"
          className={isActive ? 'sb-btn sb-btn-primary' : 'sb-btn sb-btn-amber'}
          aria-pressed={isActive}
          onClick={() => {
            onTakeStage(weekly.topic, weekly.weekNumber);
          }}
        >
          {isActive ? `${weekly.label} active` : "Take this week's stage"}
        </button>
      </div>
    </aside>
  );
}
