/**
 * @module features/SpeakBooth/CoachPanel
 * Calls `POST /api/coach` for Gemini feedback and falls back cleanly to
 * deterministic rule feedback, labelling the source honestly ("AI coach" vs "Quick feedback").
 */
import { useEffect, useState, type ReactElement } from 'react';
import type { BoothLangCode } from '../../core/booth-lang';
import type { CoachApiResponse } from '../../core/coach-prompt';
import type { SpeechScore } from '../../core/speech-score';
import type { SpeakTopic } from '../../core/topics';
import { requestCoachFeedback } from '../../lib/api-client';

/** Props for {@link CoachPanel}. */
export interface CoachPanelProps {
  readonly lang?: BoothLangCode;
  readonly topic: SpeakTopic;
  readonly transcript: string;
  readonly score: SpeechScore;
}

/** Fetches coaching feedback from `/api/coach` with automatic rules fallback. */
function useCoachFeedback(
  lang: BoothLangCode,
  topic: SpeakTopic,
  transcript: string,
  score: SpeechScore,
): CoachApiResponse | null {
  const [feedback, setFeedback] = useState<CoachApiResponse | null>(null);
  useEffect(() => {
    let active = true;
    const durationSec =
      score.wpm > 0 ? Math.max(1, Math.round((score.wordCount / score.wpm) * 60)) : 30;
    void requestCoachFeedback({
      topic: topic.prompt,
      transcript,
      durationSec,
      lang,
      metrics: {
        wpm: score.wpm,
        fillerCount: score.fillerCount,
        wordCount: score.wordCount,
        longestPauseSeconds: score.longestPauseSeconds,
      },
    }).then((res) => {
      if (active) setFeedback(res);
    });
    return () => {
      active = false;
    };
  }, [lang, topic.prompt, transcript, score]);
  return feedback;
}

function CoachList({
  title,
  items,
}: {
  readonly title: string;
  readonly items: readonly string[];
}): ReactElement {
  return (
    <div>
      <p className="sb-coach-label">{title}</p>
      <ul className="sb-tips">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Fetches and renders structured coaching strengths, fixes, next drill and rewrite. */
export function CoachPanel({
  lang = 'en-IN',
  topic,
  transcript,
  score,
}: CoachPanelProps): ReactElement {
  const feedback = useCoachFeedback(lang, topic, transcript, score);
  if (!feedback) {
    return (
      <div className="sb-coach-box" role="status" aria-live="polite">
        <p className="sb-muted">Preparing coaching feedback…</p>
      </div>
    );
  }
  const badgeLabel = feedback.source === 'ai' ? 'AI coach' : 'Quick feedback';
  return (
    <div className="sb-coach-box" aria-live="polite">
      <div className="sb-coach-head">
        <span className="sb-category">{badgeLabel}</span>
      </div>
      <div className="sb-coach-cols">
        <CoachList title="What worked" items={feedback.strengths} />
        <CoachList title="Focus next" items={feedback.fixes} />
      </div>
      <p className="sb-coach-drill">
        <strong>Next drill:</strong> {feedback.nextDrill}
      </p>
      <p className="sb-coach-rewrite">
        <strong>Sharper line:</strong> &ldquo;{feedback.rewrite}&rdquo;
      </p>
    </div>
  );
}
