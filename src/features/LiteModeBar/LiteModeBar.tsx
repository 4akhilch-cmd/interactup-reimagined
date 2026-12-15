/**
 * @module features/LiteModeBar
 * Accessible footer-anchored Lite mode toggle and data-saver status banner
 * ("Lite mode is on — saving your data") for tier-2/3 phones.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { applyLiteAttribute, detectLiteMode, persistLiteMode } from '../../core/lite-mode';

/** Renders the Lite mode status label and toggle button. */
export function LiteModeBar(): ReactElement {
  const [lite, setLite] = useState<boolean>(() => detectLiteMode());

  useEffect(() => {
    applyLiteAttribute(lite);
  }, [lite]);

  const handleToggle = (): void => {
    const next = !lite;
    persistLiteMode(next);
    setLite(next);
  };

  return (
    <div className="lm-bar" role="region" aria-label="Data saver controls">
      {lite && (
        <span className="lm-status" role="status">
          Lite mode is on — saving your data
        </span>
      )}
      <button type="button" className="lm-toggle" aria-pressed={lite} onClick={handleToggle}>
        {lite ? 'Turn off Lite mode' : 'Data-saver Lite mode'}
      </button>
    </div>
  );
}
