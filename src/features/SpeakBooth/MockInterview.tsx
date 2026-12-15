/**
 * @module features/SpeakBooth/MockInterview
 * 3-question placement & internship Mock Interview mode (10 s think timer +
 * 60 s answer each), using the shared Speak Booth scorer, SpeechInsights,
 * and optional `/api/coach` feedback (with instant rules fallback).
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { pickInterviewSet, type InterviewQuestion } from '../../content/interview';
import type { BoothLangCode } from '../../core/booth-lang';
import type { CoachApiResponse } from '../../core/coach-prompt';
import { scoreSpeech, type SpeechScore } from '../../core/speech-score';
import { requestCoachFeedback } from '../../lib/api-client';
import { buildInsightsProps, SpeechInsights } from './SpeechInsights';
import { TypedFallback } from './TypedFallback';

interface InterviewAnswer {
  readonly question: InterviewQuestion;
  readonly transcript: string;
  readonly score: SpeechScore;
  readonly coach: CoachApiResponse | null;
}

const THINK_SECONDS = 10;
const ANSWER_SECONDS = 60;

function useThinkCountdown(active: boolean, onDone: () => void): number {
  const [secs, setSecs] = useState(THINK_SECONDS);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setSecs((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          onDone();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [active, onDone]);
  return secs;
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

function InterviewSummary({
  answers,
  onRestart,
}: {
  readonly answers: readonly InterviewAnswer[];
  readonly onRestart: () => void;
}): ReactElement {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);
  const avg = Math.round(
    answers.reduce((sum, a) => sum + a.score.overall, 0) / Math.max(1, answers.length),
  );
  return (
    <div className="sb-mode-card">
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="sb-coach-label"
        role="status"
        aria-live="polite"
      >
        Mock interview summary · 3 answers
      </h3>
      <p className="sb-duo-score">{avg}/100 average</p>
      <div className="sb-iv-list">
        {answers.map((ans, idx) => (
          <InterviewAnswerCard key={ans.question.id} ans={ans} idx={idx} />
        ))}
      </div>
      <button type="button" className="sb-btn sb-btn-primary" onClick={onRestart}>
        Start a fresh 3-question mock
      </button>
    </div>
  );
}

function thinkMilestone(secs: number): string {
  if (secs === THINK_SECONDS) return '10 seconds think time started.';
  if (secs === 0) return 'Think time over.';
  return '';
}

function InterviewThinkStep({
  question,
  index,
  onBegin,
}: {
  readonly question: InterviewQuestion;
  readonly index: number;
  readonly onBegin: () => void;
}): ReactElement {
  const secs = useThinkCountdown(true, onBegin);
  return (
    <div className="sb-mode-card">
      <p className="sr-only" role="status" aria-live="polite">
        {thinkMilestone(secs)}
      </p>
      <p className="sb-coach-label">
        Question {index + 1} of 3 · {question.tag} · Think time ({secs}s)
      </p>
      <p className="sb-prompt">&ldquo;{question.prompt}&rdquo;</p>
      <p className="sb-muted">{question.focus}</p>
      <button type="button" className="sb-btn sb-btn-amber" onClick={onBegin}>
        Start answering now (60 s)
      </button>
    </div>
  );
}

function fetchInterviewCoach(
  question: InterviewQuestion,
  text: string,
  score: SpeechScore,
  lang: BoothLangCode,
): Promise<CoachApiResponse> {
  return requestCoachFeedback({
    topic: question.prompt,
    transcript: text,
    durationSec: ANSWER_SECONDS,
    lang,
    metrics: {
      wpm: score.wpm,
      fillerCount: score.fillerCount,
      wordCount: score.wordCount,
      longestPauseSeconds: 0,
    },
  });
}

function InterviewAnswerStep({
  question,
  index,
  lang,
  onSubmit,
  onCancel,
}: {
  readonly question: InterviewQuestion;
  readonly index: number;
  readonly lang: BoothLangCode;
  readonly onSubmit: (text: string) => void;
  readonly onCancel: () => void;
}): ReactElement {
  return (
    <div className="sb-mode-card">
      <p className="sb-coach-label">
        Question {index + 1} of 3 · {question.tag} · 60 s answer
      </p>
      <p className="sb-prompt">&ldquo;{question.prompt}&rdquo;</p>
      <TypedFallback lang={lang} onSubmit={onSubmit} onCancel={onCancel} />
    </div>
  );
}

function useInterviewFlow(lang: BoothLangCode) {
  const [setOffset, setSetOffset] = useState(0);
  const questions = pickInterviewSet(3, setOffset);
  const [qIndex, setQIndex] = useState(0);
  const [stage, setStage] = useState<'think' | 'answer' | 'summary'>('think');
  const [answers, setAnswers] = useState<readonly InterviewAnswer[]>([]);
  const restart = (): void => {
    setSetOffset((n) => n + 1);
    setQIndex(0);
    setAnswers([]);
    setStage('think');
  };
  const current = questions[qIndex] ?? questions[0];
  const submit = (text: string): void => {
    if (!current) return;
    const score = scoreSpeech({ transcript: text, durationSeconds: ANSWER_SECONDS, lang });
    setAnswers((prev) => [...prev, { question: current, transcript: text, score, coach: null }]);
    if (qIndex + 1 >= questions.length) setStage('summary');
    else {
      setQIndex(qIndex + 1);
      setStage('think');
    }
    void fetchInterviewCoach(current, text, score, lang).then((coach) => {
      setAnswers((prev) => prev.map((a) => (a.question.id === current.id ? { ...a, coach } : a)));
    });
  };
  return { setOffset, qIndex, stage, setStage, answers, current, restart, submit };
}

/** Renders the 3-question Mock Interview mode inside Speak Booth. */
export function MockInterview({ lang }: { readonly lang: BoothLangCode }): ReactElement {
  const f = useInterviewFlow(lang);
  if (f.stage === 'summary' || !f.current) {
    return <InterviewSummary answers={f.answers} onRestart={f.restart} />;
  }
  if (f.stage === 'think') {
    return (
      <InterviewThinkStep
        key={`${String(f.setOffset)}-${String(f.qIndex)}`}
        question={f.current}
        index={f.qIndex}
        onBegin={() => {
          f.setStage('answer');
        }}
      />
    );
  }
  return (
    <InterviewAnswerStep
      question={f.current}
      index={f.qIndex}
      lang={lang}
      onSubmit={f.submit}
      onCancel={f.restart}
    />
  );
}
