/**
 * @module features/CircleQuiz
 * Three-question interactive quiz matching visitors to their top 3 InteractUp programmes.
 */
import { motion, useReducedMotion } from 'motion/react';
import { useState, type ReactElement } from 'react';
import {
  matchPrograms,
  QUIZ_QUESTIONS,
  type QuizAnswers,
  type QuizOutcome,
  type QuizQuestion,
} from '../../core/match';
import { useAudience } from '../../hooks/useAudience';
import { QuizResults } from './QuizResults';
import './circle-quiz.css';

type PartialAnswers = Partial<Record<'goal' | 'style' | 'time', string>>;

/** Returns the CSS class for a single progress dot. */
function dotClassName(idx: number, step: number): string {
  if (idx < step) return 'cq-dot cq-dot-done';
  if (idx === step) return 'cq-dot cq-dot-active';
  return 'cq-dot';
}

/** Renders the 3 progress dots for the current step. */
function ProgressDots({ step }: { readonly step: number }): ReactElement {
  return (
    <div className="cq-header">
      <span className="cq-step-label">
        {step < QUIZ_QUESTIONS.length
          ? `Question ${String(step + 1)} of ${String(QUIZ_QUESTIONS.length)}`
          : 'Your matches'}
      </span>
      <div className="cq-dots" aria-hidden="true">
        {QUIZ_QUESTIONS.map((q, idx) => (
          <span key={q.id} className={dotClassName(idx, step)} />
        ))}
      </div>
    </div>
  );
}

interface QuestionStepProps {
  readonly question: QuizQuestion;
  readonly selectedId: string | undefined;
  readonly canGoBack: boolean;
  readonly onSelect: (optionId: string) => void;
  readonly onBack: () => void;
}

/** Renders one quiz question with big tappable options and optional Back button. */
function QuestionStep(props: QuestionStepProps): ReactElement {
  const { question, selectedId, canGoBack, onSelect, onBack } = props;
  return (
    <>
      <h3 className="cq-question">{question.prompt}</h3>
      <div className="cq-options">
        {question.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={selectedId === opt.id ? 'cq-option cq-option-selected' : 'cq-option'}
            onClick={() => {
              onSelect(opt.id);
            }}
          >
            <span className="cq-option-title">{opt.label}</span>
            <span className="cq-option-detail">{opt.detail}</span>
          </button>
        ))}
      </div>
      {canGoBack && (
        <div className="cq-footer-row">
          <button type="button" className="cq-link-btn cq-link-ghost" onClick={onBack}>
            Back
          </button>
        </div>
      )}
    </>
  );
}

/** Converts partial quiz state into a full {@link QuizOutcome}. */
function computeOutcome(answers: PartialAnswers): QuizOutcome {
  const finalAnswers: QuizAnswers = {
    goal: answers.goal ?? '',
    style: answers.style ?? '',
    time: answers.time ?? '',
  };
  return matchPrograms(finalAnswers);
}

interface QuizState {
  readonly step: number;
  readonly answers: PartialAnswers;
  readonly outcome: QuizOutcome | null;
}

const INITIAL_QUIZ: QuizState = { step: 0, answers: {}, outcome: null };

function advanceQuiz(state: QuizState, current: QuizQuestion, optionId: string): QuizState {
  const answers: PartialAnswers = { ...state.answers, [current.id]: optionId };
  if (state.step + 1 < QUIZ_QUESTIONS.length) {
    return { step: state.step + 1, answers, outcome: null };
  }
  return { step: QUIZ_QUESTIONS.length, answers, outcome: computeOutcome(answers) };
}

/**
 * Interactive Find Your Circle 3-question quiz with zero required props.
 * @returns The quiz widget.
 */
export function CircleQuiz(): ReactElement {
  const { audience, setAudience } = useAudience();
  const reducedMotion = Boolean(useReducedMotion());
  const [state, setState] = useState<QuizState>(INITIAL_QUIZ);
  const current = QUIZ_QUESTIONS[state.step];

  const handleSelect = (optionId: string): void => {
    if (!current) return;
    const next = advanceQuiz(state, current, optionId);
    setState(next);
    if (next.outcome && audience === null) setAudience(next.outcome.suggestedAudience);
  };

  const handleRetake = (): void => {
    setState(INITIAL_QUIZ);
  };
  const handleBack = (): void => {
    setState((prev) => ({ ...prev, step: Math.max(0, prev.step - 1) }));
  };

  return (
    <div className="cq-shell">
      <ProgressDots step={state.step} />
      <motion.div
        key={state.step}
        initial={reducedMotion ? false : { opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.22 }}
      >
        {state.outcome && <QuizResults matches={state.outcome.matches} onRetake={handleRetake} />}
        {!state.outcome && current && (
          <QuestionStep
            question={current}
            selectedId={state.answers[current.id]}
            canGoBack={state.step > 0}
            onSelect={handleSelect}
            onBack={handleBack}
          />
        )}
      </motion.div>
    </div>
  );
}
