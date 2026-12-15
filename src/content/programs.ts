/**
 * InteractUp's 13 initiatives and live competitions, copied from interactup.in
 * (14 Dec 2026). Wording is shortened but every fact is real.
 */
import { LINKS, type Cta } from './links';

/** Which of the four audiences a piece of content serves. */
export type Audience = 'student' | 'college' | 'company' | 'founder';

/** Filter groups used on the live site. */
export type ProgramTrack = 'stage' | 'careers' | 'startups' | 'wellness';

/** One InteractUp initiative. */
export interface Program {
  readonly id: string;
  readonly name: string;
  readonly kicker: string;
  readonly summary: string;
  readonly track: ProgramTrack;
  readonly audiences: readonly Audience[];
  readonly cta: Cta;
}

const join = (href: string): Cta => ({ label: 'Apply', href });

/** All 13 InteractUp initiatives. */
export const PROGRAMS: readonly Program[] = [
  {
    id: 'core',
    name: 'Core Student Community',
    kicker: 'Mock Interviews & Contests',
    summary:
      'Mock interviews, national speaking competitions and peer learning across every academic stream.',
    track: 'stage',
    audiences: ['student'],
    cta: join(LINKS.whatsappCommunity),
  },
  {
    id: 'fluency',
    name: 'Fluency & Weekend Sessions',
    kicker: 'Soft & Interpersonal Skills',
    summary:
      "Weekly certified fluency batches, impromptu debates and Shweta Shukla's 4-person coaching. 100% free.",
    track: 'stage',
    audiences: ['student'],
    cta: join(LINKS.fluencyCoachingForm),
  },
  {
    id: 'theatre',
    name: 'Theatre Group',
    kicker: 'Stage Acting & Expression',
    summary:
      'Acting, storytelling and scriptwriting collectives that build vocal projection and stage presence.',
    track: 'stage',
    audiences: ['student'],
    cta: join(LINKS.theatreForm),
  },
  {
    id: 'inspiretalk',
    name: 'InspireTalk',
    kicker: 'Leaders & Founders',
    summary:
      'Speaker sessions where industry leaders, VPs and founders share real execution playbooks.',
    track: 'stage',
    audiences: ['student', 'founder'],
    cta: join(LINKS.whatsappCommunity),
  },
  {
    id: 'professionals',
    name: 'InteractUp Professionals',
    kicker: 'Networking & Career Moves',
    summary: 'Cross-industry meetups with job openings, referrals and career transitions.',
    track: 'careers',
    audiences: ['student', 'company'],
    cta: join(LINKS.professionalsCityForm),
  },
  {
    id: 'nutrients',
    name: 'Mind Nutrients',
    kicker: 'Valuations, AI & Strategy',
    summary:
      'Invite-only peer sessions on financial valuation, the latest AI tools and business strategy.',
    track: 'careers',
    audiences: ['student'],
    cta: join(LINKS.mindNutrientsForm),
  },
  {
    id: 'branding',
    name: 'LinkedIn Personal Branding',
    kicker: 'Profile & Audience Growth',
    summary: 'Profile optimisation, organic reach growth and CV reviews.',
    track: 'careers',
    audiences: ['student'],
    cta: join(LINKS.linkedinBranding),
  },
  {
    id: 'live-projects',
    name: 'Live Projects',
    kicker: 'Audits, Research & Corporate',
    summary:
      'Multi-city stock, mystery and fixed-asset audits, market research and corporate collaborations.',
    track: 'startups',
    audiences: ['student', 'company', 'college'],
    cta: join(LINKS.whatsappTeam),
  },
  {
    id: 'blueprint',
    name: 'Blueprint Syndicate',
    kicker: 'Build & Test New Ideas',
    summary: 'Builders design business models, prototype concepts and test ideas live.',
    track: 'startups',
    audiences: ['founder'],
    cta: join(LINKS.blueprintSyndicateForm),
  },
  {
    id: 'startup-group',
    name: 'Start-Up Group',
    kicker: 'Funding Expos & Summits',
    summary: 'Early-stage startups meet funding expos, VC pathways and pitch arenas.',
    track: 'startups',
    audiences: ['founder', 'company'],
    cta: join(LINKS.blueprintSyndicateForm),
  },
  {
    id: 'connect-circle',
    name: 'Connect Circle',
    kicker: 'Friendships & Wellbeing',
    summary: 'Curated circles of 10-12 peers where strangers become real friends.',
    track: 'wellness',
    audiences: ['student', 'founder'],
    cta: join(LINKS.connectCircleForm),
  },
  {
    id: 'social',
    name: 'InteractUp Social',
    kicker: 'Schools & Community Care',
    summary: 'Grassroots drives in schools and local communities for education and civic impact.',
    track: 'wellness',
    audiences: ['college', 'company'],
    cta: join(LINKS.whatsappCommunity),
  },
  {
    id: 'international',
    name: 'InteractUp International',
    kicker: 'Global Delegates & Summits',
    summary: 'Monthly international youth conferences uniting delegates across countries.',
    track: 'wellness',
    audiences: ['student', 'college'],
    cta: join(LINKS.whatsappCommunity),
  },
];

/** A competition currently open on Unstop. */
export interface Competition {
  readonly name: string;
  readonly tag: string;
  readonly summary: string;
  readonly href: string;
}

/** Competitions open on Unstop as of 14 Dec 2026. */
export const COMPETITIONS: readonly Competition[] = [
  {
    name: "Be a Co-Founder: Build India's Next Social Experiences Brand",
    tag: 'Entrepreneurship',
    summary:
      'Build a real venture; top performers may join as co-founders. Investment of up to ₹1,00,000 for the most promising venture.',
    href: 'https://unstop.com/competitions/be-a-co-founder-strangers-meet-and-event-hosting-interactup-1825465',
  },
  {
    name: 'InteractUp NEXUS National Hackathon',
    tag: 'Technology',
    summary:
      'Redesign and deploy InteractUp’s website. ₹50,000 pool plus a ₹50,000 exceptional-work bonus.',
    href: 'https://unstop.com/hackathons/interactup-nexus-national-hackathon-interactup-1828645',
  },
  {
    name: 'The Great Debate: Delimitation and Political Representation',
    tag: 'Debate',
    summary:
      'Assigned sides, crossfire and surprise motions on population-based representation vs federal fairness.',
    href: 'https://unstop.com/competitions/the-great-debate-delimitation-and-the-future-of-political-representation-interactup-1839490',
  },
  {
    name: 'Valuation Vanguard 2026',
    tag: 'Finance',
    summary:
      'Free live mentorship on financial modelling and valuation, then a company research report.',
    href: 'https://unstop.com/competitions/valuation-vanguard-2026-live-mentorship-financial-modelling-and-valuation-from-basics-to-advanced-interactu-1839496',
  },
];
