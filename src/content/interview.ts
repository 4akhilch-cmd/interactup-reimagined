/**
 * @module content/interview
 * Honest, plainly written placement & internship mock interview questions
 * used in the Speak Booth's 3-question Mock Interview mode (60 s each).
 */

/** A single mock interview prompt. */
export interface InterviewQuestion {
  readonly id: string;
  readonly tag: string;
  readonly prompt: string;
  readonly focus: string;
}

/** Plain, common Indian campus placement & early-career interview questions. */
export const INTERVIEW_QUESTIONS: readonly InterviewQuestion[] = [
  {
    id: 'iv-intro',
    tag: 'Opening',
    prompt: 'Tell me about yourself and one experience that shaped how you work.',
    focus: 'Structure: present → past highlight → why you are here.',
  },
  {
    id: 'iv-disagreement',
    tag: 'Teamwork',
    prompt: 'Tell me about a time you handled a disagreement in a team or project.',
    focus: 'Use STAR: situation, your action, and the concrete outcome.',
  },
  {
    id: 'iv-why-role',
    tag: 'Motivation',
    prompt: 'Why this role, and what would you want to learn in your first 90 days?',
    focus: 'Connect one real skill you bring to a real problem the role solves.',
  },
  {
    id: 'iv-project',
    tag: 'Execution',
    prompt: 'Walk me through a project you built or led and one trade-off you made.',
    focus: 'State the goal, your exact contribution, and what you would improve.',
  },
  {
    id: 'iv-growth',
    tag: 'Self-awareness',
    prompt: 'What is one skill you are actively improving right now, and how?',
    focus: 'Name the gap honestly and the weekly habit you use to close it.',
  },
];

/** Picks `count` (default 3) distinct interview questions starting at `offset`. */
export function pickInterviewSet(count = 3, offset = 0): readonly InterviewQuestion[] {
  const total = INTERVIEW_QUESTIONS.length;
  const out: InterviewQuestion[] = [];
  for (let i = 0; i < Math.min(count, total); i += 1) {
    const q = INTERVIEW_QUESTIONS[(offset + i) % total];
    if (q) out.push(q);
  }
  return out;
}
