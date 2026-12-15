/**
 * Public entry for the interactive features. App.tsx imports
 * only from here; each feature is code-split via `React.lazy` with a height-matched
 * Suspense skeleton so the initial JS bundle stays lean on mobile.
 */
import { createLazyFeature } from './LazyFeature';

/** Lazy-loaded Speak Booth interactive feature. */
export const SpeakBooth = createLazyFeature(
  async () => ({ default: (await import('./SpeakBooth/SpeakBooth')).SpeakBooth }),
  'lf-skel-booth',
  'Loading Speak Booth…',
);

/** Lazy-loaded Programme Explorer interactive feature. */
export const ProgramExplorer = createLazyFeature(
  async () => ({ default: (await import('./ProgramExplorer/ProgramExplorer')).ProgramExplorer }),
  'lf-skel-explorer',
  'Loading programmes…',
);

/** Lazy-loaded Find Your Circle 3-question quiz. */
export const CircleQuiz = createLazyFeature(
  async () => ({ default: (await import('./CircleQuiz/CircleQuiz')).CircleQuiz }),
  'lf-skel-quiz',
  'Loading Find Your Circle quiz…',
);

/** Lazy-loaded Company Project Brief Builder. */
export const ProjectBriefBuilder = createLazyFeature(
  async () => ({
    default: (await import('./ProjectBriefBuilder/ProjectBriefBuilder')).ProjectBriefBuilder,
  }),
  'lf-skel-brief',
  'Loading Project Brief Builder…',
);

/** Lazy-loaded Campus Chapter enquiry form for colleges. */
export const CampusEnquiry = createLazyFeature(
  async () => ({ default: (await import('./CampusEnquiry/CampusEnquiry')).CampusEnquiry }),
  'lf-skel-brief',
  'Loading campus enquiry form…',
);
