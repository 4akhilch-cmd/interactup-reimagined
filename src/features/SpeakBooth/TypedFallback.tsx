/**
 * @module features/SpeakBooth/TypedFallback
 * Accessible typed-response mode when Web Speech API or mic access is unavailable.
 */
import { useRef, useState, type ReactElement, type SyntheticEvent } from 'react';
import type { BoothLangCode } from '../../core/booth-lang';
import { tokenizeWords } from '../../core/speech-score';

/** Props for {@link TypedFallback}. */
export interface TypedFallbackProps {
  readonly lang?: BoothLangCode;
  readonly onSubmit: (text: string, elapsedSeconds: number) => void;
  readonly onCancel: () => void;
}

/** Computes elapsed typing duration in seconds, clamped to a minimum of 5 s. */
function elapsedTypingSeconds(startedAt: number): number {
  return Math.max(5, Math.round((Date.now() - startedAt) / 1000));
}

/**
 * Textarea fallback that scores typed responses using typing duration for WPM.
 * @param props - Submission and cancel handlers.
 * @returns The typed Speak Booth form.
 */
export function TypedFallback(props: TypedFallbackProps): ReactElement {
  const { lang = 'en-IN', onSubmit, onCancel } = props;
  const [text, setText] = useState('');
  const startedAtRef = useRef<number>(0);
  const wordCount = tokenizeWords(text, lang).length;

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSubmit(text, elapsedTypingSeconds(startedAtRef.current));
  };

  return (
    <form className="sb-typed-form" onSubmit={handleSubmit}>
      <label className="sb-typed-label" htmlFor="sb-typed-input">
        Type what you would say in 30 seconds
      </label>
      <textarea
        id="sb-typed-input"
        className="sb-textarea"
        placeholder="Open with your main point, add one real example, and land your takeaway..."
        value={text}
        onChange={(e) => {
          if (startedAtRef.current === 0) startedAtRef.current = Date.now();
          setText(e.target.value);
        }}
      />
      <div className="sb-typed-footer">
        <p className="sb-muted">{wordCount} words typed</p>
        <div className="sb-actions">
          <button type="button" className="sb-btn sb-btn-ghost" onClick={onCancel}>
            Back
          </button>
          <button type="submit" className="sb-btn sb-btn-primary" disabled={wordCount === 0}>
            Score my response
          </button>
        </div>
      </div>
    </form>
  );
}
