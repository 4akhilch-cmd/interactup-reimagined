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

const SKEL_BRIEF = 'lf-skel-brief';

/** Lazy-loaded Company Project Brief Builder. */
export const ProjectBriefBuilder = createLazyFeature(
  async () => ({
    default: (await import('./ProjectBriefBuilder/ProjectBriefBuilder')).ProjectBriefBuilder,
  }),
  SKEL_BRIEF,
  'Loading Project Brief Builder…',
);

/** Lazy-loaded Campus Chapter enquiry form for colleges. */
export const CampusEnquiry = createLazyFeature(
  async () => ({ default: (await import('./CampusEnquiry/CampusEnquiry')).CampusEnquiry }),
  SKEL_BRIEF,
  'Loading campus enquiry form…',
);

/** Lazy-loaded bulletin strip backed by `GET /api/content` (hides when empty). */
export const BulletinStrip = createLazyFeature(
  async () => ({ default: (await import('./BulletinStrip/BulletinStrip')).BulletinStrip }),
  'lf-skel-none',
  'Loading bulletin…',
);

/** Lazy-loaded horizontal proof strip of real InteractUp event posters. */
export const OnStageGallery = createLazyFeature(
  async () => ({ default: (await import('./OnStageGallery/OnStageGallery')).OnStageGallery }),
  SKEL_BRIEF,
  'Loading event posters…',
);
