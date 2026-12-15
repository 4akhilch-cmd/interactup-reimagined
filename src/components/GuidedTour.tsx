/**
 * @module components/GuidedTour
 * Spotlight overlay and ink-bordered card guiding first-time visitors and
 * judges through InteractUp's 6 signature stops. Docks to the bottom on phone.
 */
import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { TOUR_STEPS, type TourStep } from '../core/tour';
import { isReducedMotion } from './motionPrefs';

/** Props for {@link GuidedTour}. */
export interface GuidedTourProps {
  readonly open: boolean;
  readonly index: number;
  readonly onNext: () => void;
  readonly onPrev: () => void;
  readonly onClose: () => void;
}

function updateSpotVars(spot: HTMLDivElement | null, selector: string): void {
  if (!spot) return;
  const target = document.querySelector(selector);
  if (!target) {
    spot.style.setProperty('--spot-o', '0');
    return;
  }
  const rect = target.getBoundingClientRect();
  const pad = 8;
  spot.style.setProperty('--spot-x', `${String(Math.max(4, rect.left - pad))}px`);
  spot.style.setProperty('--spot-y', `${String(Math.max(4, rect.top - pad))}px`);
  spot.style.setProperty(
    '--spot-w',
    `${String(Math.min(window.innerWidth - 8, rect.width + pad * 2))}px`,
  );
  spot.style.setProperty(
    '--spot-h',
    `${String(Math.min(window.innerHeight - 8, rect.height + pad * 2))}px`,
  );
  spot.style.setProperty('--spot-o', '1');
}

interface SpotlightOpts {
  readonly open: boolean;
  readonly step: TourStep | undefined;
  readonly spotRef: RefObject<HTMLDivElement | null>;
  readonly cardRef: RefObject<HTMLDivElement | null>;
  readonly onClose: () => void;
}

function useTourSpotlight({ open, step, spotRef, cardRef, onClose }: SpotlightOpts): void {
  useEffect(() => {
    if (!open || !step) return;
    const target = document.querySelector(step.selector);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }
    const sync = (): void => {
      updateSpotVars(spotRef.current, step.selector);
    };
    const timer = window.setTimeout(sync, 260);
    sync();
    cardRef.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, step, spotRef, cardRef, onClose]);
}

interface TourCardProps {
  readonly step: TourStep;
  readonly index: number;
  readonly cardRef: RefObject<HTMLDivElement | null>;
  readonly onNext: () => void;
  readonly onPrev: () => void;
  readonly onClose: () => void;
}

function TourCard({ step, index, cardRef, onNext, onPrev, onClose }: TourCardProps): ReactElement {
  const isFirst = index === 0;
  const isLast = index === TOUR_STEPS.length - 1;
  return (
    <div
      ref={cardRef}
      className="paper-card tour-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      tabIndex={-1}
    >
      <div className="tour-card-top">
        <span className="card-index">
          Step {String(index + 1)} / {String(TOUR_STEPS.length)}
        </span>
        <button type="button" className="tour-skip" onClick={onClose}>
          Skip
        </button>
      </div>
      <h3 id="tour-title" className="tour-title">
        {step.title}
      </h3>
      <p className="tour-body">{step.body}</p>
      <div className="tour-actions">
        <button type="button" className="btn btn-secondary" onClick={onPrev} disabled={isFirst}>
          Back
        </button>
        <button type="button" className="btn btn-ink" onClick={onNext}>
          {isLast ? 'Finish tour' : 'Next →'}
        </button>
      </div>
    </div>
  );
}

/**
 * Renders the 6-step spotlight tour overlay and card when `open` is true.
 * @param props Tour state and navigation callbacks.
 * @returns The tour overlay or `null` when closed.
 */
export function GuidedTour({
  open,
  index,
  onNext,
  onPrev,
  onClose,
}: GuidedTourProps): ReactElement | null {
  const spotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = TOUR_STEPS[index];
  useTourSpotlight({ open, step, spotRef, cardRef, onClose });

  if (!open || !step) return null;

  return (
    <div className="tour-layer">
      <div ref={spotRef} className="tour-spotlight" aria-hidden="true" />
      <TourCard
        step={step}
        index={index}
        cardRef={cardRef}
        onNext={onNext}
        onPrev={onPrev}
        onClose={onClose}
      />
    </div>
  );
}
