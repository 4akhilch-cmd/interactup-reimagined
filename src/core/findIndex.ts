/**
 * @module core/findIndex
 * Pure search index and fuzzy matcher for the ⌘K / "Find anything" palette.
 * Indexes all 13 programmes, open competitions, page sections, forms, WhatsApp,
 * the partner one-pager, and the judge case study — real InteractUp entries only.
 */
import { LINKS } from '../content/links';
import { COMPETITIONS, PROGRAMS } from '../content/programs';

/** A single searchable destination in the Find Anything palette. */
export interface FindItem {
  readonly id: string;
  readonly title: string;
  readonly category: 'Section' | 'Programme' | 'Competition' | 'Quick link';
  readonly subtitle: string;
  readonly href: string;
  readonly external?: boolean;
  readonly tags: readonly string[];
}

const CAT_SECTION = 'Section' as const;
const CAT_QUICK = 'Quick link' as const;

const SECTION_ITEMS: readonly FindItem[] = [
  {
    id: 'sec-stage',
    title: 'Home & Interactive India Map',
    category: CAT_SECTION,
    subtitle: 'Official Survey of India map and pan-India hubs',
    href: '#stage',
    tags: ['home', 'hero', 'map', 'india', 'delhi', 'mumbai', 'bengaluru', 'kolkata'],
  },
  {
    id: 'sec-lens',
    title: 'Choose Your Path (Audience Lens)',
    category: CAT_SECTION,
    subtitle: 'Tailor the page for Student, College, Company, or Founder',
    href: '#lens',
    tags: ['student', 'college', 'company', 'founder', 'role', 'audience'],
  },
  {
    id: 'sec-members',
    title: 'What You Get as a Member',
    category: CAT_SECTION,
    subtitle: '8 free member benefits from InteractUp',
    href: '#member-benefits',
    tags: ['benefits', 'member', 'free', 'certificates', 'cv', 'meetups'],
  },
  {
    id: 'sec-booth',
    title: 'The Speak Booth (7 Languages)',
    category: CAT_SECTION,
    subtitle: '30-second impromptu speaking challenge with instant coaching',
    href: '#booth',
    tags: ['speak', 'mic', 'voice', 'hindi', 'tamil', 'telugu', 'bengali', 'marathi', 'kannada'],
  },
  {
    id: 'sec-programmes',
    title: 'Explore 13 Programmes',
    category: CAT_SECTION,
    subtitle: 'Filter every InteractUp ecosystem by track or audience',
    href: '#programmes',
    tags: ['programs', 'ecosystems', 'tracks', 'coaching', 'theatre'],
  },
  {
    id: 'sec-circle',
    title: 'Find Your Circle (3-Question Quiz)',
    category: CAT_SECTION,
    subtitle: 'Match with your top 3 InteractUp programmes',
    href: '#circle',
    tags: ['quiz', 'match', 'recommend', 'circle'],
  },
  {
    id: 'sec-competitions',
    title: 'Live Competitions on Unstop',
    category: CAT_SECTION,
    subtitle: 'National hackathons, debates, valuation & co-founder tracks',
    href: '#competitions',
    tags: ['unstop', 'hackathon', 'debate', 'finance', 'prizes'],
  },
  {
    id: 'sec-colleges',
    title: 'Colleges & Official Campus Chapters',
    category: CAT_SECTION,
    subtitle: '7 benefits for partner colleges and immersion cohorts',
    href: '#colleges',
    tags: ['campus', 'chapter', 'university', 'delegation', 'immersion'],
  },
  {
    id: 'sec-partners',
    title: 'Partners & Brand Collaborations',
    category: CAT_SECTION,
    subtitle: 'Field audits, youth research, activations & brief builder',
    href: '#partners',
    tags: ['companies', 'brands', 'sponsor', 'audit', 'research', 'brief'],
  },
  {
    id: 'sec-founders',
    title: 'Founders: Idea to Funding Arena',
    category: CAT_SECTION,
    subtitle: 'Blueprint Syndicate, Start-Up Group and Connect Circle',
    href: '#founders',
    tags: ['startup', 'pitch', 'vc', 'funding', 'builders'],
  },
  {
    id: 'sec-faq',
    title: 'Asked Often (FAQ)',
    category: CAT_SECTION,
    subtitle: 'Real answers about joining, chapters, cities and partnering',
    href: '#faq',
    tags: ['faq', 'questions', 'free', 'experience', 'help'],
  },
  {
    id: 'sec-join',
    title: 'Join & Application Portal',
    category: CAT_SECTION,
    subtitle: 'Every official InteractUp form and community link',
    href: '#join',
    tags: ['apply', 'portal', 'forms', 'join'],
  },
];

const QUICK_LINK_ITEMS: readonly FindItem[] = [
  {
    id: 'ql-whatsapp',
    title: 'Join Free on WhatsApp Community',
    category: CAT_QUICK,
    subtitle: 'Official InteractUp WhatsApp group (100% free)',
    href: LINKS.whatsappCommunity,
    external: true,
    tags: ['whatsapp', 'join', 'community', 'free'],
  },
  {
    id: 'ql-member-form',
    title: 'Fill the Member Sign-Up Form',
    category: CAT_QUICK,
    subtitle: 'Official Google Form for new InteractUp members',
    href: LINKS.memberSignupForm,
    external: true,
    tags: ['form', 'signup', 'member', 'register'],
  },
  {
    id: 'ql-whatsapp-team',
    title: 'Message the InteractUp Team',
    category: CAT_QUICK,
    subtitle: 'Direct WhatsApp for brand & college partnerships',
    href: LINKS.whatsappTeam,
    external: true,
    tags: ['contact', 'team', 'partner', 'whatsapp'],
  },
  {
    id: 'ql-partner-pdf',
    title: 'Partner One-Pager (Printable A4)',
    category: CAT_QUICK,
    subtitle: 'One-page printable brief for brands and sponsors',
    href: '/partners',
    tags: ['pdf', 'one-pager', 'print', 'partners', 'brands'],
  },
  {
    id: 'ql-judge-60s',
    title: 'Judge InteractUp in 60 seconds',
    category: CAT_QUICK,
    subtitle: '6-step live evaluation checklist for InteractUp Nexus 2026',
    href: '/judge',
    tags: ['judge', '60s', 'checklist', 'demo', 'evaluation', 'staff'],
  },
  {
    id: 'ql-case-study',
    title: 'Case study: old site vs new',
    category: CAT_QUICK,
    subtitle: 'Before/after Lighthouse metrics, slider & architecture',
    href: '/case-study',
    tags: ['case study', 'judge', 'staff', 'lighthouse', 'before', 'after'],
  },
  {
    id: 'ql-ops-console',
    title: 'Ops console',
    category: CAT_QUICK,
    subtitle: 'InteractUp staff operations & live configuration status',
    href: '/ops',
    tags: ['ops', 'staff', 'judge', 'console', 'admin'],
  },
  {
    id: 'ql-verify-scorecard',
    title: 'Verify a scorecard',
    category: CAT_QUICK,
    subtitle: 'Verify a signed InteractUp Speak Booth certificate or scorecard',
    href: '/verify',
    tags: ['verify', 'scorecard', 'certificate', 'judge', 'staff'],
  },
  {
    id: 'ql-system-health',
    title: 'System health',
    category: CAT_QUICK,
    subtitle: 'Live /api/health JSON status for judges & InteractUp staff',
    href: '/api/health',
    external: true,
    tags: ['health', 'status', 'api', 'judge', 'staff', 'uptime'],
  },
];

const PROGRAM_ITEMS: readonly FindItem[] = PROGRAMS.map((p) => ({
  id: `prog-${p.id}`,
  title: p.name,
  category: 'Programme',
  subtitle: p.kicker,
  href: `/programmes/${p.id}`,
  tags: [p.track, ...p.audiences, p.kicker.toLowerCase()],
}));

const COMPETITION_ITEMS: readonly FindItem[] = COMPETITIONS.map((c, idx) => ({
  id: `comp-${String(idx)}`,
  title: c.name,
  category: 'Competition',
  subtitle: `${c.tag} · Open on Unstop`,
  href: c.href,
  external: true,
  tags: [c.tag.toLowerCase(), 'unstop', 'competition'],
}));

/** Complete searchable index of InteractUp sections, programmes, competitions and quick links. */
export const FIND_ITEMS: readonly FindItem[] = [
  ...QUICK_LINK_ITEMS,
  ...SECTION_ITEMS,
  ...PROGRAM_ITEMS,
  ...COMPETITION_ITEMS,
];

function isSubsequence(needle: string, haystack: string): boolean {
  let ni = 0;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi += 1) {
    if (haystack[hi] === needle[ni]) ni += 1;
  }
  return ni === needle.length;
}

function scoreToken(token: string, title: string, haystack: string): number {
  if (title.startsWith(token)) return 40;
  if (title.includes(token)) return 24;
  if (haystack.includes(token)) return 14;
  if (token.length >= 2 && isSubsequence(token, title)) return 6;
  return 0;
}

/**
 * Scores a single {@link FindItem} against a normalized query string.
 * @param query User search text.
 * @param item Candidate item from {@link FIND_ITEMS}.
 * @returns Non-negative relevance score (`0` means no match).
 */
export function fuzzyScore(query: string, item: FindItem): number {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;
  const title = item.title.toLowerCase();
  const haystack = `${title} ${item.subtitle.toLowerCase()} ${item.tags.join(' ').toLowerCase()}`;
  let total = 0;
  for (const token of tokens) {
    const pts = scoreToken(token, title, haystack);
    if (pts === 0) return 0;
    total += pts;
  }
  return total;
}

/**
 * Filters and ranks palette items by fuzzy match on title, subtitle and tags.
 * @param query Search query string.
 * @param items Optional custom item list (defaults to {@link FIND_ITEMS}).
 * @returns Ranked matching items (up to 12 when query is empty).
 */
export function searchFindItems(
  query: string,
  items: readonly FindItem[] = FIND_ITEMS,
): readonly FindItem[] {
  if (!query.trim()) return items.slice(0, 12);
  return items
    .map((item) => ({ item, score: fuzzyScore(query, item) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
