/**
 * @module core/on-stage-data
 * Verified InteractUp event posters downloaded from `https://interactup.in/assets/gallery/`
 * on 15 Dec 2026. Every title, speaker, and date is taken strictly from the poster itself.
 */

/** One real InteractUp event poster displayed in {@link OnStageGallery}. */
export interface OnStagePoster {
  readonly id: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly meta: string;
  readonly alt: string;
}

/** Eight verified InteractUp event posters (480w WebP, quality 70). */
export const ON_STAGE_POSTERS: readonly OnStagePoster[] = [
  {
    id: 'bain_talk',
    src: '/gallery/bain_talk-480.webp',
    width: 473,
    height: 575,
    title: 'Shailendra Singh — VP, Bain & Company',
    meta: '18 January · Live Virtual Session',
    alt: 'InteractUp event poster: Think You Need an IIM ABC to Crack MBB? Featuring Shailendra Singh, Vice President at Bain & Company, 18 January, 10:00 AM IST, Live Virtual Session.',
  },
  {
    id: 'paytm_talk',
    src: '/gallery/paytm_talk-480.webp',
    width: 480,
    height: 677,
    title: 'Leadership Insights — Ashish Agarwal, VP, Paytm',
    meta: '31st August · Virtual',
    alt: 'InteractUp event poster: Leadership Insights with Ashish Agarwal, Vice President at Paytm, 31st August, 11:30 AM, Virtual session plus Debate and Fun Group Competition.',
  },
  {
    id: 'volvo_talk',
    src: '/gallery/volvo_talk-480.webp',
    width: 480,
    height: 681,
    title: 'Shaping Leaders: The HR Talk — Aravind Warrier',
    meta: '14th Sept, 2025 · HR Lead, Volvo India',
    alt: 'InteractUp event poster: Shaping Leaders: The HR Talk with Aravind Warrier, HR Lead at Volvo India, plus Intense Battle competition, 14th September 2025, 12:00 PM to 2:00 PM.',
  },
  {
    id: 'inspire_rajeev',
    src: '/gallery/inspire_rajeev-480.webp',
    width: 480,
    height: 611,
    title: 'InspireTalk: Consulting Unlocked — Rajeev Tiwary',
    meta: '16th Nov, 2025 · Online',
    alt: 'InteractUp InspireTalk poster: Consulting Unlocked with Rajeev Tiwary, Strategy Consultant, 16th November 2025, 12:00 Noon, Online, Open to All.',
  },
  {
    id: 'inspire_agam',
    src: '/gallery/inspire_agam-480.webp',
    width: 480,
    height: 600,
    title: 'InspireTalk: Courage to Choose Uncertainty — Agam Agarwal',
    meta: '29th Nov, 2025 · Online',
    alt: 'InteractUp InspireTalk poster: The Courage to Choose Uncertainty with Agam Agarwal, CoFounder of Anyway, 29th November 2025, 10:30 AM, Online.',
  },
  {
    id: 'meetup_bangalore',
    src: '/gallery/meetup_bangalore-480.webp',
    width: 478,
    height: 717,
    title: 'InteractUp Professionals: Free MBA Meetup, Bangalore',
    meta: 'Indiranagar · 6 PM – 8 PM',
    alt: 'InteractUp Professionals event poster: Free MBA Professionals Meetup in Bangalore at Indiranagar, 6 PM to 8 PM, networking and industry talk.',
  },
  {
    id: 'orators_arena',
    src: '/gallery/orators_arena-480.webp',
    width: 480,
    height: 601,
    title: "The Orator's Arena: Battle of Minds",
    meta: '28th September · Virtual Mode',
    alt: "InteractUp event poster: The Orator's Arena: Battle of Minds, 28th September, Virtual Mode, 12 PM, featuring public speaking challenges, extempore sparks and case battle.",
  },
  {
    id: 'turncoat',
    src: '/gallery/turncoat-480.webp',
    width: 480,
    height: 606,
    title: 'InteractUp Presents: Turncoat',
    meta: '4th Jan · 11:00 AM',
    alt: 'InteractUp event poster: Turncoat speaking practice event — speak for and against the same topic, 4th January, 11:00 AM.',
  },
];
