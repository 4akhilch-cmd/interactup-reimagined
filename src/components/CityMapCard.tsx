/**
 * @module components/CityMapCard
 * Editorial paper card (desktop) / bottom sheet (phone) opened when a visitor
 * taps or activates a hub dot on {@link IndiaLineMap}. Displays only real
 * pan-India programmes and competitions from `src/content/programs.ts`.
 */
import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { LINKS } from '../content/links';
import { COMPETITIONS, PROGRAMS } from '../content/programs';
import type { SvgCityPoint } from '../scene/indiaOutline';

const FEATURED_PROGRAM_IDS = new Set(['core', 'fluency', 'live-projects', 'blueprint']);
const PAN_INDIA_PROGRAMS = PROGRAMS.filter((p) => FEATURED_PROGRAM_IDS.has(p.id));
const OPEN_COMPETITIONS = COMPETITIONS.slice(0, 2);

/** Props for {@link CityMapCard}. */
export interface CityMapCardProps {
  readonly hub: SvgCityPoint;
  readonly onClose: () => void;
}

function useEscapeClose(onClose: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
}

function CitySheetLists(): ReactElement {
  return (
    <div className="city-sheet-lists">
      <div>
        <p className="city-sheet-subhead">Pan-India programmes</p>
        <ul className="city-sheet-list">
          {PAN_INDIA_PROGRAMS.map((p) => (
            <li key={p.id}>{p.name}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="city-sheet-subhead">Open on Unstop</p>
        <ul className="city-sheet-list">
          {OPEN_COMPETITIONS.map((c) => (
            <li key={c.name}>{c.name}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CitySheetHeader({
  cityName,
  closeRef,
  onClose,
}: {
  readonly cityName: string;
  readonly closeRef: RefObject<HTMLButtonElement | null>;
  readonly onClose: () => void;
}): ReactElement {
  return (
    <div className="city-sheet-head">
      <div>
        <p className="card-index">Open to members across India</p>
        <h3 id="city-sheet-title" className="city-sheet-title">
          {cityName}
        </h3>
      </div>
      <button
        ref={closeRef}
        type="button"
        className="city-sheet-close"
        aria-label={`Close ${cityName} details`}
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
}

/**
 * Renders the interactive city detail sheet/card with pan-India programmes and Join CTA.
 * @param props Active hub metadata and close callback.
 * @returns The city dialog backdrop and paper card.
 */
export function CityMapCard({ hub, onClose }: CityMapCardProps): ReactElement {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEscapeClose(onClose);

  useEffect(() => {
    closeRef.current?.focus();
  }, [hub.name]);

  return (
    <div
      className="city-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-sheet-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="paper-card city-sheet-card">
        <CitySheetHeader cityName={hub.name} closeRef={closeRef} onClose={onClose} />
        <p className="city-sheet-note">
          Every InteractUp programme and Unstop competition is open to members across India,
          including {hub.name}.
        </p>
        <CitySheetLists />
        <a
          className="btn btn-ink city-sheet-cta"
          href={LINKS.whatsappCommunity}
          target="_blank"
          rel="noopener noreferrer"
        >
          Join the community
        </a>
      </div>
    </div>
  );
}
