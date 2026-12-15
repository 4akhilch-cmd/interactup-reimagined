/**
 * @module core/program-media
 * Maps InteractUp programme IDs to their 640w WebP initiative illustrations
 * sourced from `interactup.in/assets/initiatives/`.
 */

/** Verified 640w programme illustration metadata for `ProgramCard`. */
export interface ProgramPhoto {
  readonly id: string;
  readonly src640: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
}

const WIDTH = 640;
const HEIGHT = 361;

const PHOTO_ENTRIES: readonly (readonly [string, Omit<ProgramPhoto, 'width' | 'height'>])[] = [
  [
    'core',
    {
      id: 'moment-01',
      src640: '/moments/moment-01-640.webp',
      alt: 'Illustration of a speaker at a wooden lectern addressing a panel and audience in a sunlit hall.',
    },
  ],
  [
    'fluency',
    {
      id: 'moment-02',
      src640: '/moments/moment-02-640.webp',
      alt: 'Illustration of a young woman speaking with a clip-on microphone to a circle of students.',
    },
  ],
  [
    'theatre',
    {
      id: 'moment-03',
      src640: '/moments/moment-03-640.webp',
      alt: 'Illustration of three performers rehearsing an expressive scene on a wooden stage.',
    },
  ],
  [
    'inspiretalk',
    {
      id: 'moment-04',
      src640: '/moments/moment-04-640.webp',
      alt: 'Illustration of a speaker holding a handheld microphone before a packed auditorium.',
    },
  ],
  [
    'professionals',
    {
      id: 'moment-05',
      src640: '/moments/moment-05-640.webp',
      alt: 'Illustration of six young professionals collaborating around a table with laptops.',
    },
  ],
  [
    'nutrients',
    {
      id: 'moment-06',
      src640: '/moments/moment-06-640.webp',
      alt: 'Illustration of a presenter pointing to a strategy and valuation chart in a seminar room.',
    },
  ],
  [
    'branding',
    {
      id: 'moment-07',
      src640: '/moments/moment-07-640.webp',
      alt: 'Illustration of a young woman reviewing a growth chart on a laptop at a wooden desk.',
    },
  ],
  [
    'live-projects',
    {
      id: 'moment-08',
      src640: '/moments/moment-08-640.webp',
      alt: 'Illustration of three team members reviewing an inventory tablet beside warehouse shelving.',
    },
  ],
  [
    'blueprint',
    {
      id: 'moment-09',
      src640: '/moments/moment-09-640.webp',
      alt: 'Illustration of a builder sketching a user flow on a whiteboard while teammates prototype.',
    },
  ],
  [
    'connect-circle',
    {
      id: 'moment-10',
      src640: '/moments/moment-10-640.webp',
      alt: 'Illustration of five peers seated in a sunlit room in conversation over mugs of tea.',
    },
  ],
  [
    'social',
    {
      id: 'moment-11',
      src640: '/moments/moment-11-640.webp',
      alt: 'Illustration of volunteers outdoors handing notebooks to smiling schoolchildren.',
    },
  ],
  [
    'international',
    {
      id: 'moment-12',
      src640: '/moments/moment-12-640.webp',
      alt: 'Illustration of a young delegate speaking from a podium in an international conference chamber.',
    },
  ],
];

const PHOTO_MAP = new Map<string, ProgramPhoto>(
  PHOTO_ENTRIES.map(([programId, item]) => [programId, { ...item, width: WIDTH, height: HEIGHT }]),
);

/** Returns the 640w illustration metadata for a programme ID, or `undefined` if none exists. */
export function getProgramPhoto(programId: string): ProgramPhoto | undefined {
  return PHOTO_MAP.get(programId);
}
