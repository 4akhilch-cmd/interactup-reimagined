/**
 * @module features/SpeakBooth/SharedCardBanner
 * Viral-loop banner rendered when a visitor arrives via `/?card=<params>`,
 * displaying the shared `/api/card` score card and a "Try it yourself ->" CTA.
 */
import { useState, type ReactElement } from 'react';
import { buildCardImageUrl, parseCardParams } from '../../core/card-params';

/** Reads and parses `?card=` from the current window URL if present. */
function readSharedCardFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('card');
  if (!raw) return null;
  return parseCardParams(new URLSearchParams(raw));
}

/**
 * Renders a shared Speak Booth score card when `?card=` is present in the URL.
 * @returns Banner element or `null` when no shared card param exists.
 */
export function SharedCardBanner(): ReactElement | null {
  const [dismissed, setDismissed] = useState(false);
  const shared = dismissed ? null : readSharedCardFromUrl();
  if (!shared) return null;

  const imgUrl = buildCardImageUrl({
    topicId: shared.topicId,
    score: shared.score,
    wpm: shared.wpm,
    fillers: shared.fillers,
  });

  const handleTry = (): void => {
    setDismissed(true);
    document.getElementById('booth')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <aside className="sb-shared-banner" aria-label="Shared Speak Booth score card">
      <img
        className="sb-shared-img"
        src={imgUrl}
        width={1200}
        height={630}
        alt={`Shared Speak Booth score: ${String(shared.score)} out of 100 at ${String(shared.wpm)} WPM`}
      />
      <div className="sb-actions">
        <button type="button" className="sb-btn sb-btn-amber" onClick={handleTry}>
          Try it yourself →
        </button>
      </div>
    </aside>
  );
}
