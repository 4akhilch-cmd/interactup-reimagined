/**
 * @module core/match
 * Pure, weighted rule engine for the 3-question "Find Your Circle" quiz.
 */
import { PROGRAMS, type Audience, type Program } from '../content/programs';

/** Question identifier in the 3-step quiz. */
export type QuizQuestionId = 'goal' | 'style' | 'time';

/** One selectable answer in a quiz question. */
export interface QuizOption {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly weights: Readonly<Record<string, number>>;
  readonly reason: string;
  readonly suggestedAudience?: Audience;
}

/** One question in the Find Your Circle quiz. */
export interface QuizQuestion {
  readonly id: QuizQuestionId;
  readonly prompt: string;
  readonly options: readonly QuizOption[];
}

/** Answers selected across the three quiz questions. */
export interface QuizAnswers {
  readonly goal: string;
  readonly style: string;
  readonly time: string;
}

/** A single recommended programme with its rule-derived explanation. */
export interface ProgramMatch {
  readonly program: Program;
  readonly score: number;
  readonly why: string;
}

/** Complete quiz recommendation payload. */
export interface QuizOutcome {
  readonly matches: readonly ProgramMatch[];
  readonly suggestedAudience: Audience;
}

/** The three Find Your Circle questions and their weighted programme mappings. */
export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'goal',
    prompt: 'What do you want most?',
    options: [
      {
        id: 'speak',
        label: 'Speak with confidence on stage',
        detail: 'Beat stage fear, sharpen fluency and own any room.',
        weights: { fluency: 5, core: 4, theatre: 4, inspiretalk: 2 },
        reason: 'Builds stage poise, vocal clarity and live speaking confidence.',
        suggestedAudience: 'student',
      },
      {
        id: 'career',
        label: 'Accelerate my career & skills',
        detail: 'Valuation, AI workflows, LinkedIn reach and referrals.',
        weights: { professionals: 5, nutrients: 4, branding: 4, 'live-projects': 3 },
        reason: 'Sharpens practical career skills, profile reach and peer referrals.',
        suggestedAudience: 'student',
      },
      {
        id: 'build',
        label: 'Launch a startup or live project',
        detail: 'Prototype ideas, lead field projects and pitch investors.',
        weights: { blueprint: 5, 'startup-group': 5, 'live-projects': 4, inspiretalk: 2 },
        reason: 'Connects you with fellow builders, live execution and pitch arenas.',
        suggestedAudience: 'founder',
      },
      {
        id: 'belong',
        label: 'Find real friends & campus impact',
        detail: 'Curated circles, social drives and global youth summits.',
        weights: { 'connect-circle': 5, international: 4, social: 4, core: 2 },
        reason: 'Surrounds you with high-trust circles and campus-wide impact.',
        suggestedAudience: 'college',
      },
    ],
  },
  {
    id: 'style',
    prompt: 'How do you like to grow?',
    options: [
      {
        id: 'stage-live',
        label: 'Live stages, debates & acting',
        detail: 'Learning by stepping up in front of an audience.',
        weights: { theatre: 4, core: 4, fluency: 3, international: 2 },
        reason: 'Gives you live speaking rooms, debates and immediate feedback.',
      },
      {
        id: 'small-circle',
        label: 'Intimate small-group circles',
        detail: 'Tight-knit 4-to-12 person rooms where everyone knows you.',
        weights: { 'connect-circle': 4, fluency: 4, nutrients: 3, blueprint: 2 },
        reason: 'Matches your preference for focused small-group peer coaching.',
      },
      {
        id: 'real-work',
        label: 'Hands-on execution & projects',
        detail: 'Solving real company briefs and grassroots challenges.',
        weights: { 'live-projects': 5, blueprint: 4, 'startup-group': 3, social: 3 },
        reason: 'Puts you directly onto real-world projects and deliverables.',
      },
      {
        id: 'mentors',
        label: 'Playbooks from leaders & mentors',
        detail: 'Sessions with VPs, founders and seasoned practitioners.',
        weights: { inspiretalk: 5, professionals: 4, branding: 3, nutrients: 3 },
        reason: 'Brings practical execution playbooks straight from industry leaders.',
      },
    ],
  },
  {
    id: 'time',
    prompt: 'How much time per week?',
    options: [
      {
        id: 'light',
        label: '1–2 hours (weekends)',
        detail: 'High-impact sessions that fit around classes or work.',
        weights: { fluency: 3, inspiretalk: 3, branding: 3, 'connect-circle': 2 },
        reason: 'Fits cleanly into weekend sessions without overloading your schedule.',
      },
      {
        id: 'steady',
        label: '3–5 hours (steady habit)',
        detail: 'Weekly practice, peer reviews and active community rounds.',
        weights: { core: 3, nutrients: 3, theatre: 3, professionals: 3, international: 2 },
        reason: 'Rewards a consistent weekly rhythm with visible skill gains.',
      },
      {
        id: 'deep',
        label: '6+ hours (all-in builder)',
        detail: 'Deep ownership on ventures, audits or campus chapters.',
        weights: { 'live-projects': 4, blueprint: 4, 'startup-group': 4, social: 3 },
        reason: 'Built for high-ownership sprints, ventures and multi-city execution.',
      },
    ],
  },
];

/** Finds the selected option objects for the given quiz answers. */
function resolveSelectedOptions(answers: QuizAnswers): readonly QuizOption[] {
  const chosen: QuizOption[] = [];
  for (const question of QUIZ_QUESTIONS) {
    const pickedId = answers[question.id];
    const match = question.options.find((opt) => opt.id === pickedId);
    if (match) chosen.push(match);
  }
  return chosen;
}

/**
 * Scores all programmes against the user's 3 quiz answers and returns the top 3.
 * @param answers - Selected option IDs for goal, style and time.
 * @param programs - Optional programme catalogue (defaults to {@link PROGRAMS}).
 * @returns Top 3 ranked programmes with one-line reasons and a suggested audience.
 */
export function matchPrograms(
  answers: QuizAnswers,
  programs: readonly Program[] = PROGRAMS,
): QuizOutcome {
  const selected = resolveSelectedOptions(answers);
  const suggestedAudience = selected[0]?.suggestedAudience ?? 'student';

  const ranked = programs.map((program, index) => {
    let score = 0;
    let topWeight = -1;
    let why = program.summary;

    for (const option of selected) {
      const weight = option.weights[program.id] ?? 0;
      score += weight;
      if (weight > topWeight) {
        topWeight = weight;
        why = option.reason;
      }
    }
    return { program, score, why, index };
  });

  ranked.sort((a, b) => b.score - a.score || a.index - b.index);

  return {
    matches: ranked.slice(0, 3).map(({ program, score, why }) => ({ program, score, why })),
    suggestedAudience,
  };
}
