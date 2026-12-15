/**
 * @module components/StageCurtain
 * First-visit velvet curtain opening (600 ms) that parts two dark stage panels,
 * persisted via `sessionStorage` and skipped under `prefers-reduced-motion`.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { isReducedMotion } from './motionPrefs';

const CURTAIN_KEY = 'iu-curtain-seen';

function shouldShowCurtain(): boolean {
  if (isReducedMotion()) return false;
  try {
    return window.sessionStorage.getItem(CURTAIN_KEY) !== '1';
  } catch {
    return false;
  }
}

/**
 * Renders the one-time velvet stage curtain overlay on first visit.
 * @returns The curtain overlay or null once opened/skipped.
 */
export function StageCurtain(): ReactElement | null {
  const [visible, setVisible] = useState(shouldShowCurtain);

  useEffect(() => {
    if (!visible) return;
    try {
      window.sessionStorage.setItem(CURTAIN_KEY, '1');
    } catch {
      // Ignore storage failures in restricted contexts.
    }
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 680);
    return () => {
      window.clearTimeout(timer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="stage-curtain" aria-hidden="true">
      <div className="curtain-panel curtain-left" />
      <div className="curtain-panel curtain-right" />
    </div>
  );
}
