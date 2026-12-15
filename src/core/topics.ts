/**
 * @module core/topics
 * Curated impromptu speaking prompts for the InteractUp Speak Booth.
 */

/** Thematic category for an impromptu speaking prompt. */
export type TopicCategory =
  'Stage & Fear' | 'Leadership' | 'Campus Life' | "India's Future" | 'Debate Motion';

/** One impromptu speaking prompt. */
export interface SpeakTopic {
  readonly id: string;
  readonly category: TopicCategory;
  readonly prompt: string;
}

const STAGE: TopicCategory = 'Stage & Fear';
const LEADERSHIP: TopicCategory = 'Leadership';
const CAMPUS: TopicCategory = 'Campus Life';
const INDIA: TopicCategory = "India's Future";
const DEBATE: TopicCategory = 'Debate Motion';

/** Thirty real-world impromptu prompts in InteractUp's speaking spirit. */
export const SPEAK_TOPICS: readonly SpeakTopic[] = [
  {
    id: 'stage-1',
    category: STAGE,
    prompt:
      'Describe the moment you felt most nervous speaking in public and what helped you push through.',
  },
  {
    id: 'stage-2',
    category: STAGE,
    prompt: 'Why is starting imperfectly better than waiting until you feel completely ready?',
  },
  {
    id: 'stage-3',
    category: STAGE,
    prompt: 'Explain your favourite skill to a ten-year-old in thirty seconds.',
  },
  {
    id: 'stage-4',
    category: STAGE,
    prompt: 'What is one silence or pause that spoke louder than words in your life?',
  },
  {
    id: 'stage-5',
    category: STAGE,
    prompt: 'Pitch yourself for a dream role without mentioning your degree or GPA.',
  },
  {
    id: 'stage-6',
    category: STAGE,
    prompt: 'How do you win back an audience in the first five seconds after forgetting your line?',
  },
  {
    id: 'lead-1',
    category: LEADERSHIP,
    prompt: 'What separates a loud speaker from a leader people actually trust?',
  },
  {
    id: 'lead-2',
    category: LEADERSHIP,
    prompt: 'You have 48 hours to rally 50 strangers for a campus event. What is your first move?',
  },
  {
    id: 'lead-3',
    category: LEADERSHIP,
    prompt: 'Tell us about a time you changed your mind because someone challenged you well.',
  },
  {
    id: 'lead-4',
    category: LEADERSHIP,
    prompt: 'Should a team leader protect morale first or chase the deadline first?',
  },
  {
    id: 'lead-5',
    category: LEADERSHIP,
    prompt: 'What is the most underrated habit of great student founders?',
  },
  {
    id: 'lead-6',
    category: LEADERSHIP,
    prompt: 'How do you give honest feedback to a close friend without breaking trust?',
  },
  {
    id: 'campus-1',
    category: CAMPUS,
    prompt:
      'What is one thing every college should teach in the first semester that it never does?',
  },
  {
    id: 'campus-2',
    category: CAMPUS,
    prompt: 'Do campus clubs teach more about the real world than lecture halls?',
  },
  {
    id: 'campus-3',
    category: CAMPUS,
    prompt: 'Convince a shy first-year student to attend their first open-mic tonight.',
  },
  {
    id: 'campus-4',
    category: CAMPUS,
    prompt: 'What makes a college chapter feel like a real community instead of a WhatsApp group?',
  },
  {
    id: 'campus-5',
    category: CAMPUS,
    prompt:
      'If you could redesign college placements from scratch, what single rule would you change?',
  },
  {
    id: 'campus-6',
    category: CAMPUS,
    prompt: 'How can students from Tier-2 and Tier-3 campuses outcompete anyone in the country?',
  },
  {
    id: 'india-1',
    category: INDIA,
    prompt: 'Which problem in your city could a student-led startup solve this year?',
  },
  {
    id: 'india-2',
    category: INDIA,
    prompt: 'Will AI make human communication less valuable or ten times more valuable?',
  },
  {
    id: 'india-3',
    category: INDIA,
    prompt: 'What does India need more of right now: better engineers or better storytellers?',
  },
  {
    id: 'india-4',
    category: INDIA,
    prompt: 'How can young Indians turn local campus ideas into global communities?',
  },
  {
    id: 'india-5',
    category: INDIA,
    prompt: 'What is one stereotype about Gen-Z at work that you want to bust today?',
  },
  {
    id: 'india-6',
    category: INDIA,
    prompt: 'Why does face-to-face community matter even more in an always-online decade?',
  },
  {
    id: 'debate-1',
    category: DEBATE,
    prompt: 'This house believes attendance mandates hurt real learning more than they help.',
  },
  {
    id: 'debate-2',
    category: DEBATE,
    prompt:
      'This house would replace written exams with live oral defences for every major subject.',
  },
  {
    id: 'debate-3',
    category: DEBATE,
    prompt:
      'This house believes every graduate should spend six months working in a small startup.',
  },
  {
    id: 'debate-4',
    category: DEBATE,
    prompt:
      'This house believes personal branding helps early-career students more than cold applications.',
  },
  {
    id: 'debate-5',
    category: DEBATE,
    prompt: 'This house believes social media has made young people more connected yet lonelier.',
  },
  {
    id: 'debate-6',
    category: DEBATE,
    prompt:
      'This house believes multidisciplinary generalists will outperform specialists in the AI era.',
  },
];

/**
 * Picks a random topic from {@link SPEAK_TOPICS}, avoiding `excludeId` when possible.
 * @param excludeId - Optional ID of the current topic to avoid repeating.
 * @param rng - Optional random number generator in `[0, 1)` for deterministic tests.
 * @returns A speaking topic.
 */
export function pickRandomTopic(excludeId?: string, rng: () => number = Math.random): SpeakTopic {
  const pool = excludeId ? SPEAK_TOPICS.filter((t) => t.id !== excludeId) : SPEAK_TOPICS;
  const list = pool.length > 0 ? pool : SPEAK_TOPICS;
  const idx = Math.min(list.length - 1, Math.max(0, Math.floor(rng() * list.length)));
  const chosen = list[idx];
  if (chosen) return chosen;
  return { id: 'stage-1', category: STAGE, prompt: 'Start before you feel ready.' };
}
