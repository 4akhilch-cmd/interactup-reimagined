/**
 * @module features/SpeakBooth/InterviewSummary
 * Renders the 3-answer Mock Interview summary with per-question insights and coach drill.
 */
import { useEffect, useRef, type ReactElement } from 'react';
import type { InterviewQuestion } from '../../content/interview';
import type { CoachApiResponse } from '../../core/coach-prompt';
import type { SpeechScore } from '../../core/speech-score';
import { buildInsightsProps, SpeechInsights } from './SpeechInsights';

/** One completed Mock Interview answer and its optional coach response. */
export interface InterviewAnswer {
  readonly question: InterviewQuestion;
  readonly transcript: string;
  readonly score: SpeechScore;
  readonly coach: CoachApiResponse | null;
}

function InterviewAnswerCard({
  ans,
  idx,
}: {
  readonly ans: InterviewAnswer;
  readonly idx: number;
}): ReactElement {
  return (
    <article className="sb-iv-item">
      <p className="sb-coach-label">
        Q{idx + 1} · {ans.question.tag} · {ans.score.overall}/100 ({ans.score.wpm} WPM)
      </p>
      <p className="sb-muted">{ans.question.prompt}</p>
      <SpeechInsights {...buildInsightsProps(ans.score, null)} />
      {ans.coach && (
        <p className="sb-muted">
          <strong>{ans.coach.source === 'ai' ? 'AI coach' : 'Quick feedback'}:</strong>{' '}
          {ans.coach.nextDrill}
        </p>
      )}
    </article>
  );
}

/** Renders the completed 3-question Mock Interview summary card. */
export function InterviewSummary(p: {
  readonly answers: readonly InterviewAnswer[];
  readonly isSample: boolean;
  readonly onRestart: () => void;
}): ReactElement {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  const avg = Math.round(
    p.answers.reduce((sum, a) => sum + a.score.overall, 0) / Math.max(1, p.answers.length),
  );
  const title = p.isSample
    ? 'Mock interview summary · Sample speech (3 answers)'
    : 'Mock interview summary · 3 answers';
  return (
    <div className="sb-mode-card">
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="sb-coach-label"
        role="status"
        aria-live="polite"
      >
        {title}
      </h3>
      <p className="sb-duo-score">{avg}/100 average</p>
      <div className="sb-iv-list">
        {p.answers.map((ans, idx) => (
          <InterviewAnswerCard key={ans.question.id} ans={ans} idx={idx} />
        ))}
      </div>
      <button type="button" className="sb-btn sb-btn-primary" onClick={p.onRestart}>
        Start a fresh 3-question mock
      </button>
    </div>
  );
}
