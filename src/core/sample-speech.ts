/**
 * @module core/sample-speech
 * Realistic, clearly labelled sample transcripts for Solo Speak Booth, Debate Duo,
 * and Mock Interview so any judge or visitor without a microphone can experience
 * the full scoring, insights, coach, and share-card pipeline. Never presented as
 * a real member.
 */

/** Calm one-line fallback reason shown whenever browser speech capture cannot listen. */
export const FALLBACK_REASON = "Your browser can't listen here, so type or try the sample.";

/** Realistic ~60-word sample with 3 fillers (`um`, `like`, `actually`) and a 3.4 s pause. */
export const SOLO_SAMPLE_SPEECH = {
  label: 'Sample speech',
  transcript:
    'Generalists who connect code, design, and storytelling adapt faster when AI automates routine tasks. On my campus, um, our best student projects came from teams that could explain technical trade-offs in plain language. Specialists still matter deeply, like, for hard infrastructure, yet actually bridging two fields lets young builders spot real user problems and lead cross-functional teams with clarity.',
  durationSeconds: 25,
  longestPauseSeconds: 3.4,
} as const;

/** Sample 4-turn Debate Duo responses (clearly labelled as sample speech). */
export const DEBATE_SAMPLE_TURNS: readonly string[] = [
  'Multidisciplinary generalists connect engineering with real users, um, so they ship solutions that people actually adopt instead of isolated prototypes.',
  'Deep specialists build the breakthroughs everyone else depends on, like, reliable compilers, clinical protocols, and safe energy grids that require years of focus.',
  'Even great breakthroughs fail without translators who bridge teams, so actually pairing technical depth with communication wins on every modern stage.',
  'Generalists still rely on specialist foundations; without deep domain mastery, teams move fast in the wrong direction when edge cases appear.',
];

/** Sample 3-question Mock Interview answers (clearly labelled as sample speech). */
export const INTERVIEW_SAMPLE_ANSWERS: readonly string[] = [
  'I am a final-year student who loves turning campus problems into working products. Last semester, um, I led a four-person team to build an open-mic sign-up tracker that cut check-in delays in half.',
  'When our fest speaker cancelled two hours before curtain, I stayed calm, restructured the session into a live lightning-talk panel, and actually kept over two hundred students engaged until the closing vote.',
  'I want to join a team where ownership starts on day one. I bring fast prototyping, clear written updates, and the habit of testing ideas directly with real users before scaling.',
];
