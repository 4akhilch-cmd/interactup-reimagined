/**
 * @module features/SpeakBooth/ResultCard
 * Displays the Speak Booth score in a CSS-only shareable trophy card, with
 * insights, 30-day stage ladder, practice certificate, coach panel, and share CTAs.
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { LINKS } from '../../content/links';
import type { BoothLangCode } from '../../core/booth-lang';
import { encodeSharePathToken } from '../../core/card-params';
import { formatShareText, type SpeechScore } from '../../core/speech-score';
import {
  buildStageLadder,
  loadLadderEntries,
  recordLadderAttempt,
  type LadderEntry,
  type StageLadderSnapshot,
} from '../../core/stage-ladder';
import type { SpeakTopic } from '../../core/topics';
import { shareOrCopy } from '../../lib/speech-browser';
import { CertificatePanel } from './CertificatePanel';
import { CoachPanel } from './CoachPanel';
import { ShareCardSummary } from './ScoreSummary';
import { buildInsightsProps, SpeechInsights, TranscriptPreview } from './SpeechInsights';
import { StageLadder } from './StageLadder';

/** Props for {@link ResultCard}. */
export interface ResultCardProps {
  readonly lang?: BoothLangCode;
  readonly topic: SpeakTopic;
  readonly weeklyStageWeek?: number | null;
  readonly isSample?: boolean;
  readonly transcript: string;
  readonly score: SpeechScore;
  readonly onRetry: () => void;
}

function ResultActions(p: {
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
      <button type="button" className="sb-btn sb-btn-primary" onClick={p.onShareCard}>
        {p.cardStatus ?? 'Share my card'}
      </button>
      <button type="button" className="sb-btn sb-btn-ghost" onClick={p.onShare}>
        {p.shareStatus ?? 'Share your score'}
      </button>
      <button type="button" className="sb-btn sb-btn-ghost" onClick={p.onRetry}>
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

function buildCardShareUrl(opts: {
  readonly topic: SpeakTopic;
  readonly score: SpeechScore;
  readonly streak: number;
  readonly week?: number | null;
  readonly lang?: BoothLangCode;
}): string {
  return `${window.location.origin}/s/${encodeSharePathToken({
    topicId: opts.topic.id,
    score: opts.score.overall,
    wpm: opts.score.wpm,
    fillers: opts.score.fillerCount,
    ...(opts.streak >= 2 ? { streak: opts.streak } : {}),
    ...(opts.week ? { week: opts.week } : {}),
    ...(opts.lang && opts.lang !== 'en-IN' ? { lang: opts.lang } : {}),
  })}`;
}

function initLadder(
  score: SpeechScore,
  lang: BoothLangCode,
): { readonly ladder: StageLadderSnapshot; readonly previous: LadderEntry | null } {
  const existing = loadLadderEntries();
  const previous = existing[existing.length - 1] ?? null;
  const updated = recordLadderAttempt({
    score: score.overall,
    wpm: score.wpm,
    lang,
    fillers: score.fillerCount,
  });
  return { ladder: buildStageLadder(updated), previous };
}

function useShareHandlers(opts: {
  readonly topic: SpeakTopic;
  readonly score: SpeechScore;
  readonly streak: number;
  readonly week: number | null;
  readonly lang: BoothLangCode;
}) {
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [cardStatus, setCardStatus] = useState<string | null>(null);
  const onShare = (): void => {
    void shareOrCopy(formatShareText(opts.topic, opts.score)).then((o) => {
      setShareStatus(outcomeLabel(o, 'Score copied!'));
    });
  };
  const onShareCard = (): void => {
    void shareOrCopy(buildCardShareUrl(opts)).then((o) => {
      setCardStatus(outcomeLabel(o, 'Card link copied!'));
    });
  };
  return { shareStatus, cardStatus, onShare, onShareCard };
}

/** Renders the Speak Booth evaluation card with insights, ladder, scorecard and share actions. */
export function ResultCard(p: ResultCardProps): ReactElement {
  const lang = p.lang ?? 'en-IN';
  const week = p.weeklyStageWeek ?? null;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [{ ladder, previous }] = useState(() => initLadder(p.score, lang));
  const share = useShareHandlers({
    topic: p.topic,
    score: p.score,
    streak: ladder.streak,
    week,
    lang,
  });
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  return (
    <div className="sb-result">
      <h3 ref={headingRef} tabIndex={-1} className="sr-only" role="status" aria-live="polite">
        Speak Booth results ready: score {p.score.overall} out of 100.
      </h3>
      <ShareCardSummary
        topic={p.topic}
        score={p.score}
        weeklyStageWeek={week}
        isSample={Boolean(p.isSample)}
      />
      <SpeechInsights {...buildInsightsProps(p.score, previous)} />
      <StageLadder ladder={ladder} />
      <CertificatePanel bestScore={ladder.personalBest} streak={ladder.streak} week={week} />
      <CoachPanel lang={lang} topic={p.topic} transcript={p.transcript} score={p.score} />
      <TranscriptPreview segments={p.score.segments} />
      <ResultActions {...share} onRetry={p.onRetry} />
    </div>
  );
}
