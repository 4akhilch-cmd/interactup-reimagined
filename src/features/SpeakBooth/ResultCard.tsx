/**
 * @module features/SpeakBooth/ResultCard
 * Displays the Speak Booth score in a CSS-only shareable trophy card, with animated
 * score count-up, sub-score bars, highlighted transcript, tips and share/coach CTAs.
 */
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactElement } from 'react';
import { LINKS } from '../../content/links';
import type { BoothLangCode } from '../../core/booth-lang';
import { encodeCardToken } from '../../core/card-params';
import { formatShareText, type SpeechScore, type TranscriptSegment } from '../../core/speech-score';
import {
  buildStageLadder,
  recordLadderAttempt,
  type StageLadderSnapshot,
} from '../../core/stage-ladder';
import type { SpeakTopic } from '../../core/topics';
import { shareOrCopy } from '../../lib/speech-browser';
import { CoachPanel } from './CoachPanel';
import { StageLadder } from './StageLadder';

/** Props for {@link ResultCard}. */
export interface ResultCardProps {
  readonly lang?: BoothLangCode;
  readonly topic: SpeakTopic;
  readonly transcript: string;
  readonly score: SpeechScore;
  readonly onRetry: () => void;
}

/** Smoothly counts from 0 up to `target` unless reduced motion is preferred. */
function useCountUp(target: number, reduced: boolean): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reduced || target === 0) return;
    const start = performance.now();
    const duration = 600;
    let rafId = 0;
    const step = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      setShown(Math.round(target * progress));
      if (progress < 1) rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [target, reduced]);
  return reduced || target === 0 ? target : shown;
}

/** Renders a single animated horizontal sub-score bar using a CSS custom property. */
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
          ref={(el) => {
            if (el) el.style.setProperty('--pct', `${String(value)}%`);
          }}
        />
      </div>
    </div>
  );
}

/** Renders the animated overall score badge and 3 sub-score bars. */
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
  if (score.fillerSupport === 'hint') {
    return { label: 'Filler hints', value: String(score.fillerCount) };
  }
  return { label: 'Filler words', value: String(score.fillerCount) };
}

/** Renders the four numeric delivery metrics. */
function MetricsStrip({ score }: { readonly score: SpeechScore }): ReactElement {
  const filler = fillerMetric(score);
  const items = [
    { label: 'Words / min', value: String(score.wpm) },
    { label: 'Total words', value: String(score.wordCount) },
    filler,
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

/** Renders the spoken or typed transcript with filler words highlighted. */
function TranscriptPreview({
  segments,
}: {
  readonly segments: readonly TranscriptSegment[];
}): ReactElement | null {
  if (segments.length === 0) return null;
  return (
    <p className="sb-transcript-box">
      {segments.map((seg, idx) =>
        seg.isFiller ? (
          <mark key={idx} className="sb-filler">
            {seg.text}
          </mark>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </p>
  );
}

/** Renders the coaching, share-card, share-text and retry action buttons. */
function ResultActions({
  shareStatus,
  cardStatus,
  onShare,
  onShareCard,
  onRetry,
}: {
  readonly shareStatus: string | null;
  readonly cardStatus: string | null;
  readonly onShare: () => void;
  readonly onShareCard: () => void;
  readonly onRetry: () => void;
}): ReactElement {
  return (
    <div className="sb-actions">
      <a
        className="sb-btn sb-btn-amber"
        href={LINKS.fluencyCoachingForm}
        target="_blank"
        rel="noopener noreferrer"
      >
        Get coached free
      </a>
      <button type="button" className="sb-btn sb-btn-primary" onClick={onShareCard}>
        {cardStatus ?? 'Share my card'}
      </button>
      <button type="button" className="sb-btn sb-btn-ghost" onClick={onShare}>
        {shareStatus ?? 'Share your score'}
      </button>
      <button type="button" className="sb-btn sb-btn-ghost" onClick={onRetry}>
        Try another topic
      </button>
    </div>
  );
}

function outcomeLabel(outcome: 'shared' | 'copied' | 'unavailable', copiedText: string): string {
  if (outcome === 'shared') return 'Shared!';
  if (outcome === 'copied') return copiedText;
  return 'Copy unavailable in this browser';
}

function buildCardShareUrl(topic: SpeakTopic, score: SpeechScore, streak: number): string {
  const token = encodeCardToken({
    topicId: topic.id,
    score: score.overall,
    wpm: score.wpm,
    fillers: score.fillerCount,
    ...(streak >= 2 ? { streak } : {}),
  });
  return `${window.location.origin}/?card=${encodeURIComponent(token)}`;
}

function ShareCardSummary({
  topic,
  score,
}: {
  readonly topic: SpeakTopic;
  readonly score: SpeechScore;
}): ReactElement {
  return (
    <div className="sb-share-card">
      <div className="sb-share-brand">
        <span>InteractUp Speak Booth</span>
        <span>{topic.category}</span>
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

/**
 * Renders the Speak Booth evaluation card with AI/rule coaching and share actions.
 * @param props - Language, topic, transcript, computed score and retry callback.
 * @returns The result card element.
 */
export function ResultCard(props: ResultCardProps): ReactElement {
  const { lang = 'en-IN', topic, transcript, score, onRetry } = props;
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [cardStatus, setCardStatus] = useState<string | null>(null);
  const [ladder] = useState<StageLadderSnapshot>(() =>
    buildStageLadder(recordLadderAttempt({ score: score.overall, wpm: score.wpm, lang })),
  );

  const handleShare = (): void => {
    void shareOrCopy(formatShareText(topic, score)).then((o) => {
      setShareStatus(outcomeLabel(o, 'Score copied!'));
    });
  };
  const handleShareCard = (): void => {
    void shareOrCopy(buildCardShareUrl(topic, score, ladder.streak)).then((o) => {
      setCardStatus(outcomeLabel(o, 'Card link copied!'));
    });
  };

  return (
    <div className="sb-result" aria-live="polite">
      <ShareCardSummary topic={topic} score={score} />
      <StageLadder ladder={ladder} />
      <CoachPanel lang={lang} topic={topic} transcript={transcript} score={score} />
      <TranscriptPreview segments={score.segments} />
      <ResultActions
        shareStatus={shareStatus}
        cardStatus={cardStatus}
        onShare={handleShare}
        onShareCard={handleShareCard}
        onRetry={onRetry}
      />
    </div>
  );
}
