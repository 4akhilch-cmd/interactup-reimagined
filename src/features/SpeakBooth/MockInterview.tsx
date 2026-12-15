/**
 * @module features/SpeakBooth/MockInterview
 * 3-question placement & internship Mock Interview mode (10 s think timer +
 * 60 s answer each), with typed fallback, one-tap sample interview, and `/api/coach`.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { pickInterviewSet, type InterviewQuestion } from '../../content/interview';
import type { BoothLangCode } from '../../core/booth-lang';
import type { CoachApiResponse } from '../../core/coach-prompt';
import { INTERVIEW_SAMPLE_ANSWERS } from '../../core/sample-speech';
import { scoreSpeech, type SpeechScore } from '../../core/speech-score';
import { requestCoachFeedback } from '../../lib/api-client';
import { InterviewSummary, type InterviewAnswer } from './InterviewSummary';
import { TypedFallback } from './TypedFallback';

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

function thinkMilestone(secs: number): string {
  if (secs === THINK_SECONDS) return '10 seconds think time started.';
  if (secs === 0) return 'Think time over.';
  return '';
}

function InterviewThinkStep({
  question,
  index,
  onBegin,
  onSample,
}: {
  readonly question: InterviewQuestion;
  readonly index: number;
  readonly onBegin: () => void;
  readonly onSample: () => void;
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
      <div className="sb-actions">
        <button type="button" className="sb-btn sb-btn-amber" onClick={onBegin}>
          Start answering now (60 s)
        </button>
        <button type="button" className="sb-btn sb-btn-ghost" onClick={onSample}>
          No mic? Try a sample interview
        </button>
      </div>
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

function buildSampleAnswers(questions: readonly InterviewQuestion[]): InterviewAnswer[] {
  return questions.map((question, idx) => {
    const transcript = INTERVIEW_SAMPLE_ANSWERS[idx] ?? INTERVIEW_SAMPLE_ANSWERS[0] ?? '';
    return {
      question,
      transcript,
      score: scoreSpeech({ transcript, durationSeconds: ANSWER_SECONDS, lang: 'en-IN' }),
      coach: null,
    };
  });
}

interface FlowState {
  readonly setOffset: number;
  readonly qIndex: number;
  readonly stage: 'think' | 'answer' | 'summary';
  readonly answers: readonly InterviewAnswer[];
  readonly isSample: boolean;
}

const INIT_FLOW: FlowState = {
  setOffset: 0,
  qIndex: 0,
  stage: 'think',
  answers: [],
  isSample: false,
};

function useInterviewFlow(lang: BoothLangCode) {
  const [f, setF] = useState<FlowState>(INIT_FLOW);
  const questions = pickInterviewSet(3, f.setOffset);
  const current = questions[f.qIndex] ?? questions[0];
  const restart = (): void => {
    setF((prev) => ({ ...INIT_FLOW, setOffset: prev.setOffset + 1 }));
  };
  const runSample = (): void => {
    setF((prev) => ({
      ...prev,
      isSample: true,
      answers: buildSampleAnswers(questions),
      stage: 'summary',
    }));
  };
  const setStage = (stage: FlowState['stage']): void => {
    setF((prev) => ({ ...prev, stage }));
  };
  const submit = (text: string): void => {
    if (!current) return;
    const score = scoreSpeech({ transcript: text, durationSeconds: ANSWER_SECONDS, lang });
    const done = f.qIndex + 1 >= questions.length;
    setF((prev) => ({
      ...prev,
      answers: [...prev.answers, { question: current, transcript: text, score, coach: null }],
      stage: done ? 'summary' : 'think',
      qIndex: done ? prev.qIndex : prev.qIndex + 1,
    }));
    void fetchInterviewCoach(current, text, score, lang).then((coach) => {
      setF((prev) => ({
        ...prev,
        answers: prev.answers.map((a) => (a.question.id === current.id ? { ...a, coach } : a)),
      }));
    });
  };
  return { ...f, setStage, current, restart, runSample, submit };
}

/** Renders the 3-question Mock Interview mode inside Speak Booth. */
export function MockInterview({ lang }: { readonly lang: BoothLangCode }): ReactElement {
  const f = useInterviewFlow(lang);
  if (f.stage === 'summary' || !f.current) {
    return <InterviewSummary answers={f.answers} isSample={f.isSample} onRestart={f.restart} />;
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
        onSample={f.runSample}
      />
    );
  }
  return (
    <div className="sb-mode-card">
      <p className="sb-coach-label">
        Question {f.qIndex + 1} of 3 · {f.current.tag} · 60 s answer
      </p>
      <p className="sb-prompt">&ldquo;{f.current.prompt}&rdquo;</p>
      <TypedFallback
        lang={lang}
        onSubmit={f.submit}
        onCancel={f.restart}
        onTrySample={f.runSample}
        sampleLabel="No mic? Try a sample interview"
      />
    </div>
  );
}
