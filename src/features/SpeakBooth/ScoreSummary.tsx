/**
 * @module features/SpeakBooth/ScoreSummary
 * CSS-only shareable trophy card header: animated overall score badge,
 * sub-score progress bars, topic prompt, and four delivery metrics.
 */
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactElement } from 'react';
import type { SpeechScore } from '../../core/speech-score';
import type { SpeakTopic } from '../../core/topics';

function useCountUp(target: number, reduced: boolean): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reduced || target === 0) return;
    const start = performance.now();
    let rafId = 0;
    const step = (now: number): void => {
      const p = Math.min(1, (now - start) / 600);
      setShown(Math.round(target * p));
      if (p < 1) rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [target, reduced]);
  return reduced || target === 0 ? target : shown;
}

function SubScoreBar({
  label,
  value,
}: {
  readonly label: string;
  readonly value: number;
}): ReactElement {
  return (
    <div>
      <div className="sb-subscore-head">
        <span>{label}</span>
        <strong>{value}/100</strong>
      </div>
      <div
        className="sb-bar-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="sb-bar-fill"
          ref={(el) => el?.style.setProperty('--pct', `${String(value)}%`)}
        />
      </div>
    </div>
  );
}

function ScoreHeader({ score }: { readonly score: SpeechScore }): ReactElement {
  const reducedMotion = Boolean(useReducedMotion());
  const animatedScore = useCountUp(score.overall, reducedMotion);
  return (
    <div className="sb-result-top">
      <motion.div
        className="sb-score-badge"
        initial={reducedMotion ? false : { scale: 0.82, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35 }}
      >
        <span className="sb-score-num">{animatedScore}</span>
        <span className="sb-score-of">out of 100</span>
      </motion.div>
      <div className="sb-subscores">
        <SubScoreBar label="Fluency" value={score.fluency} />
        <SubScoreBar label="Clarity" value={score.clarity} />
        <SubScoreBar label="Confidence" value={score.confidence} />
      </div>
    </div>
  );
}

function fillerMetric(score: SpeechScore): { readonly label: string; readonly value: string } {
  if (score.fillerSupport === 'none') return { label: 'Filler check', value: '—' };
  const label = score.fillerSupport === 'hint' ? 'Filler hints' : 'Filler words';
  return { label, value: String(score.fillerCount) };
}

function MetricsStrip({ score }: { readonly score: SpeechScore }): ReactElement {
  const items = [
    { label: 'Words / min', value: String(score.wpm) },
    { label: 'Total words', value: String(score.wordCount) },
    fillerMetric(score),
    { label: 'Vocab variety', value: `${String(Math.round(score.uniqueRatio * 100))}%` },
  ];
  return (
    <div className="sb-metrics">
      {items.map((item) => (
        <div key={item.label} className="sb-metric">
          <span className="sb-metric-val">{item.value}</span>
          <span className="sb-metric-lbl">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Renders the trophy card summary for a completed Speak Booth attempt. */
export function ShareCardSummary({
  topic,
  score,
  weeklyStageWeek,
  isSample = false,
}: {
  readonly topic: SpeakTopic;
  readonly score: SpeechScore;
  readonly weeklyStageWeek?: number | null;
  readonly isSample?: boolean;
}): ReactElement {
  const brand = weeklyStageWeek
    ? `Week ${String(weeklyStageWeek)} stage · InteractUp Speak Booth`
    : 'InteractUp Speak Booth';
  return (
    <div className="sb-share-card">
      <div className="sb-share-brand">
        <span>{brand}</span>
        <span>{isSample ? 'Sample speech · Not a real member' : topic.category}</span>
      </div>
      <ScoreHeader score={score} />
      <p className="sb-share-topic">&ldquo;{topic.prompt}&rdquo;</p>
      <MetricsStrip score={score} />
      {score.fillerSupport === 'none' && (
        <p className="sb-filler-note">Filler check is English &amp; Hindi only for now.</p>
      )}
    </div>
  );
}
