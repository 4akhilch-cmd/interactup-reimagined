/**
 * @module features/CircleQuiz/QuizResults
 * Renders the top 3 matched programmes with one-line reasons and real apply links.
 */
import type { ReactElement } from 'react';
import { LINKS } from '../../content/links';
import type { ProgramMatch } from '../../core/match';

/** Props for {@link QuizResults}. */
export interface QuizResultsProps {
  readonly matches: readonly ProgramMatch[];
  readonly onRetake: () => void;
}

/**
 * Displays the top 3 Find Your Circle recommendations and community CTA.
 * @param props - Matched programmes and retake callback.
 * @returns The quiz results view.
 */
export function QuizResults({ matches, onRetake }: QuizResultsProps): ReactElement {
  return (
    <>
      <h3 className="cq-question">Your top 3 InteractUp circles</h3>
      <div className="cq-results-grid" aria-live="polite">
        {matches.map((item, idx) => (
          <article key={item.program.id} className="cq-result-card">
            <span className="cq-rank">Match #{idx + 1}</span>
            <h4 className="cq-result-name">{item.program.name}</h4>
            <p className="cq-result-why">{item.why}</p>
            <a
              className="cq-link-btn cq-link-primary"
              href={item.program.cta.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Apply to ${item.program.name}`}
            >
              {item.program.cta.label}
            </a>
          </article>
        ))}
      </div>
      <div className="cq-footer-row">
        <a
          className="cq-link-btn cq-link-amber"
          href={LINKS.whatsappCommunity}
          target="_blank"
          rel="noopener noreferrer"
        >
          Join the community
        </a>
        <button type="button" className="cq-link-btn cq-link-ghost" onClick={onRetake}>
          Retake quiz
        </button>
      </div>
    </>
  );
}
