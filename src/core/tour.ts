/**
 * @module core/tour
 * Pure state machine and step definitions for the 6-step "60-second tour"
 * spotlight guide (`?tour=1` or Hero CTA).
 */

/** One stop in the guided site tour. */
export interface TourStep {
  readonly id: string;
  readonly selector: string;
  readonly title: string;
  readonly body: string;
}

/** Ordered 6-step judge and first-visit tour across InteractUp. */
export const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'map',
    selector: '#stage .india-map-stage',
    title: 'Interactive Official India Map',
    body: 'Tap any of the 4 hubs to inspect pan-India programmes and open Unstop competitions.',
  },
  {
    id: 'lens',
    selector: '#lens',
    title: 'Four Audiences, Four Journeys',
    body: 'Pick Student, College, Company, or Founder to reorder the page around your goal.',
  },
  {
    id: 'booth',
    selector: '#booth',
    title: '7-Language Speak Booth',
    body: 'Take a 30-second mic challenge in English, हिन्दी, தமிழ், తెలుగు, বাংলা, मराठी, or ಕನ್ನಡ.',
  },
  {
    id: 'programmes',
    selector: '#programmes',
    title: '13 Specialised Ecosystems',
    body: 'Filter every free InteractUp programme by track or audience and apply directly.',
  },
  {
    id: 'partners',
    selector: '#partners',
    title: 'Partners & Brief Builder',
    body: 'Scope pan-India audits, youth research, or campus activations and download the A4 one-pager.',
  },
  {
    id: 'join',
    selector: '#join',
    title: '100% Free Application Portal',
    body: 'Every WhatsApp community, Google Form, and Unstop link is live and ready on day one.',
  },
];

/** Immutable state of the guided tour. */
export interface TourState {
  readonly open: boolean;
  readonly index: number;
}

/**
 * Checks whether a URL query string requests auto-starting the tour (`?tour=1`).
 * @param search Raw `window.location.search` string.
 * @returns True if `tour=1` is present.
 */
export function shouldAutoStartTour(search: string): boolean {
  return new URLSearchParams(search).get('tour') === '1';
}

/**
 * Creates the initial tour state.
 * @param autoStart Whether to start immediately on step 0.
 * @returns Initial {@link TourState}.
 */
export function createTourState(autoStart = false): TourState {
  return { open: autoStart, index: 0 };
}

/**
 * Opens the tour at step 0.
 * @returns Open {@link TourState}.
 */
export function openTour(): TourState {
  return { open: true, index: 0 };
}

/**
 * Closes the tour and resets the step index.
 * @returns Closed {@link TourState}.
 */
export function closeTour(): TourState {
  return { open: false, index: 0 };
}

/**
 * Advances to the next step, closing the tour after the final step.
 * @param state Current tour state.
 * @param total Total step count (defaults to `TOUR_STEPS.length`).
 * @returns Next {@link TourState}.
 */
export function nextTourStep(state: TourState, total = TOUR_STEPS.length): TourState {
  if (!state.open) return state;
  if (state.index + 1 >= total) return closeTour();
  return { open: true, index: state.index + 1 };
}

/**
 * Moves back one step, clamping at step 0.
 * @param state Current tour state.
 * @returns Previous {@link TourState}.
 */
export function prevTourStep(state: TourState): TourState {
  if (!state.open) return state;
  return { open: true, index: Math.max(0, state.index - 1) };
}
