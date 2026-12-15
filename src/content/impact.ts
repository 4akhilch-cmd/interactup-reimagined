/**
 * Reach, live-project and campus-partnership facts from interactup.in (14 Dec 2026).
 */

/** A headline number. `value` is what the counter animates to. */
export interface Stat {
  readonly value: number;
  readonly suffix: string;
  readonly label: string;
}

/** Headline numbers for the stats strip. */
export const STATS: readonly Stat[] = [
  { value: 6000, suffix: '+', label: 'Community members' },
  { value: 45, suffix: '+', label: 'Campus chapters' },
  { value: 120, suffix: '+', label: 'Speaking & debate showcases' },
  { value: 13, suffix: '', label: 'Specialised ecosystems' },
];

/** InteractUp's motto, used as the hero headline. */
export const TAGLINE = "You don't have to be great to start, but you have to start to be great.";
/** One-sentence description of InteractUp. */
export const MISSION =
  'A 100% free global public speaking and leadership community for students of every discipline, working professionals and founders.';

const PAST = 'Past live project';
const PAN_INDIA = 'Pan-India track';

/** A live-project service a company can commission. */
export interface ProjectTrack {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly status: typeof PAST | typeof PAN_INDIA;
}

/** Live-project services companies can commission. */
export const PROJECT_TRACKS: readonly ProjectTrack[] = [
  {
    id: 'mystery',
    name: 'Mystery Audit',
    summary: 'Store, branch and customer-experience audits with compliance reporting.',
    status: PAST,
  },
  {
    id: 'fixed-asset',
    name: 'Fixed Asset Audit',
    summary: 'Physical asset verification, tagging and location reconciliation.',
    status: PAST,
  },
  {
    id: 'stock',
    name: 'Stock Audit',
    summary: 'Warehouse and retail physical inventory verification.',
    status: PAST,
  },
  {
    id: 'research',
    name: 'Market & Youth Research',
    summary: 'Primary field surveys, retail checks and youth consumer insights.',
    status: PAN_INDIA,
  },
  {
    id: 'activation',
    name: 'Campus Activation',
    summary: 'Outreach, product launches and brand awareness across 45+ campuses.',
    status: PAN_INDIA,
  },
  {
    id: 'corporate',
    name: 'Corporate Collaborations',
    summary: 'Custom collaborations, case leagues and managed competitions.',
    status: PAN_INDIA,
  },
];

/** Cities where live projects ran. lat/lon drive the India map. */
export interface City {
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
}

/** Cities named on interactup.in as live-project locations. */
export const CITIES: readonly City[] = [
  { name: 'Delhi NCR', lat: 28.61, lon: 77.21 },
  { name: 'Mumbai', lat: 19.08, lon: 72.88 },
  { name: 'Bengaluru', lat: 12.97, lon: 77.59 },
  { name: 'Pune', lat: 18.52, lon: 73.86 },
  { name: 'Kolkata', lat: 22.57, lon: 88.36 },
];

/** The live site names only the cities above, plus "Tier-2/3 hubs". Show those as unnamed dots. */
export const OTHER_HUBS_LABEL = 'Tier-2/3 hubs';

/** A benefit a partner college unlocks. */
export interface CampusBenefit {
  readonly title: string;
  readonly summary: string;
}

/** What an official college chapter unlocks. */
export const CAMPUS_BENEFITS: readonly CampusBenefit[] = [
  {
    title: 'Campus Competitions',
    summary: 'Structured competitions that build soft skills and leadership in every discipline.',
  },
  {
    title: 'R&D Integration',
    summary:
      'Co-research new skill workflows and deploy proven student-support techniques on campus.',
  },
  {
    title: 'Campus Live Projects',
    summary: 'Industry projects brought to campus, tailored to its requirements.',
  },
  {
    title: 'Campus Internships',
    summary: 'Internship pathways aligned to campus schedules and specialisations.',
  },
  {
    title: 'International Delegation',
    summary: 'Selected students join InteractUp International monthly meets with global delegates.',
  },
  {
    title: 'Immersion Programs',
    summary: 'Flagship cohorts such as the New Delhi Edition for partner campuses.',
  },
  {
    title: 'Evolving Benefits',
    summary: 'New national initiatives and summits disclosed first to official chapters.',
  },
];

/**
 * What a member gets, as InteractUp lists it in its official community group (checked 15 Dec 2026).
 * `soon` marks items InteractUp itself labels "coming soon".
 */
export const MEMBER_BENEFITS: readonly { readonly text: string; readonly soon?: boolean }[] = [
  { text: 'A safe, fun space to improve your speaking and communication skills' },
  { text: 'Weekend soft-skill competitions' },
  { text: 'Personality development and confidence-building' },
  { text: 'Evaluations and certificates for your growth' },
  { text: 'People from diverse industries and backgrounds to connect with' },
  { text: 'City meet-ups', soon: true },
  { text: 'CV reviews, interview prep and career-focused sessions' },
  { text: 'Industry leader talks with real-world insights' },
];
