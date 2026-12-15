/**
 * @module core/debate
 * Pure state machine and verdict comparator for Debate Duo (pass-the-phone,
 * 2 speakers, zero server): coin toss → FOR 45 s → pass → AGAINST 45 s →
 * pass → FOR 20 s rebuttal → pass → AGAINST 20 s rebuttal → side-by-side verdict.
 */
import type { BoothLangCode } from './booth-lang';
import { scoreSpeech, type SpeechScore } from './speech-score';

/** Side assigned to a debater by coin toss. */
export type DebateSide = 'for' | 'against';

/** Debate turn kind (opening speech vs rebuttal). */
export type DebateRoundKind = 'opening' | 'rebuttal';

/** A single scheduled turn in a Debate Duo match. */
export interface DebateTurn {
  readonly index: number;
  readonly side: DebateSide;
  readonly kind: DebateRoundKind;
  readonly durationSec: number;
  readonly label: string;
}

/** Recorded speech for one turn. */
export interface DebateTurnRecord {
  readonly turn: DebateTurn;
  readonly speakerName: string;
  readonly transcript: string;
  readonly durationSec: number;
  readonly score: SpeechScore;
}

/** Phase of a Debate Duo match. */
export type DebatePhase = 'setup' | 'handoff' | 'speaking' | 'verdict';

/** Immutable Debate Duo match state. */
export interface DebateState {
  readonly phase: DebatePhase;
  readonly motion: string;
  readonly forSpeaker: string;
  readonly againstSpeaker: string;
  readonly turnIndex: number;
  readonly records: readonly DebateTurnRecord[];
}

/** Side-by-side metric comparison winner. */
export type MetricWinner = 'for' | 'against' | 'tie';

/** Honest rules-based comparison across FOR and AGAINST turns. */
export interface DebateVerdict {
  readonly forAvgScore: number;
  readonly againstAvgScore: number;
  readonly forWpm: number;
  readonly againstWpm: number;
  readonly forFillers: number;
  readonly againstFillers: number;
  readonly forWords: number;
  readonly againstWords: number;
  readonly clearerPace: MetricWinner;
  readonly fewerFillers: MetricWinner;
  readonly higherClarity: MetricWinner;
}

/** Fixed 4-turn sequence: FOR 45 s, AGAINST 45 s, FOR 20 s, AGAINST 20 s. */
export const DEBATE_TURNS: readonly DebateTurn[] = [
  { index: 0, side: 'for', kind: 'opening', durationSec: 45, label: 'FOR · Opening (45 s)' },
  {
    index: 1,
    side: 'against',
    kind: 'opening',
    durationSec: 45,
    label: 'AGAINST · Opening (45 s)',
  },
  { index: 2, side: 'for', kind: 'rebuttal', durationSec: 20, label: 'FOR · Rebuttal (20 s)' },
  {
    index: 3,
    side: 'against',
    kind: 'rebuttal',
    durationSec: 20,
    label: 'AGAINST · Rebuttal (20 s)',
  },
];

const IDEAL_WPM = 135;

/** Creates the initial setup state for Debate Duo. */
export function createDebateState(motion: string): DebateState {
  return {
    phase: 'setup',
    motion,
    forSpeaker: 'Speaker A',
    againstSpeaker: 'Speaker B',
    turnIndex: 0,
    records: [],
  };
}

/** Runs a fair coin toss to assign `nameA` and `nameB` to FOR and AGAINST. */
export function tossDebateSides(
  nameA: string,
  nameB: string,
  motion: string,
  rng: () => number = Math.random,
): DebateState {
  const cleanA = nameA.trim() || 'Speaker A';
  const cleanB = nameB.trim() || 'Speaker B';
  const aIsFor = rng() < 0.5;
  return {
    phase: 'handoff',
    motion: motion.trim() || 'This house believes campus communities build stronger leaders.',
    forSpeaker: aIsFor ? cleanA : cleanB,
    againstSpeaker: aIsFor ? cleanB : cleanA,
    turnIndex: 0,
    records: [],
  };
}

/** Returns the active {@link DebateTurn} for the current state, or `null` at verdict. */
export function getCurrentTurn(state: DebateState): DebateTurn | null {
  return DEBATE_TURNS[state.turnIndex] ?? null;
}

/** Returns the speaker name for the active turn. */
export function getActiveSpeakerName(state: DebateState): string {
  const turn = getCurrentTurn(state);
  if (!turn) return '';
  return turn.side === 'for' ? state.forSpeaker : state.againstSpeaker;
}

/** Moves from the pass-the-phone handoff screen into the active speaking turn. */
export function beginDebateTurn(state: DebateState): DebateState {
  if (state.phase !== 'handoff') return state;
  return { ...state, phase: 'speaking' };
}

/** Records a completed turn using the shared Speak Booth scoring engine and advances. */
export function recordDebateTurn(
  state: DebateState,
  transcript: string,
  durationSec: number,
  lang: BoothLangCode = 'en-IN',
): DebateState {
  const turn = getCurrentTurn(state);
  if (!turn) return state;
  const speakerName = getActiveSpeakerName(state);
  const score = scoreSpeech({
    transcript,
    durationSeconds: Math.max(1, durationSec),
    lang,
  });
  const records: readonly DebateTurnRecord[] = [
    ...state.records,
    { turn, speakerName, transcript, durationSec: Math.max(1, durationSec), score },
  ];
  const nextIndex = state.turnIndex + 1;
  const done = nextIndex >= DEBATE_TURNS.length;
  return {
    ...state,
    turnIndex: nextIndex,
    records,
    phase: done ? 'verdict' : 'handoff',
  };
}

function summarizeSide(
  records: readonly DebateTurnRecord[],
  side: DebateSide,
): {
  readonly avgScore: number;
  readonly avgWpm: number;
  readonly fillers: number;
  readonly words: number;
  readonly clarity: number;
} {
  const sideRecs = records.filter((r) => r.turn.side === side);
  const count = Math.max(1, sideRecs.length);
  const avgScore = Math.round(sideRecs.reduce((s, r) => s + r.score.overall, 0) / count);
  const avgWpm = Math.round(sideRecs.reduce((s, r) => s + r.score.wpm, 0) / count);
  const fillers = sideRecs.reduce((s, r) => s + r.score.fillerCount, 0);
  const words = sideRecs.reduce((s, r) => s + r.score.wordCount, 0);
  const clarity = Math.round(sideRecs.reduce((s, r) => s + r.score.clarity, 0) / count);
  return { avgScore, avgWpm, fillers, words, clarity };
}

function pickLowerWinner(forVal: number, againstVal: number): MetricWinner {
  if (forVal < againstVal) return 'for';
  if (againstVal < forVal) return 'against';
  return 'tie';
}

function pickHigherWinner(forVal: number, againstVal: number): MetricWinner {
  if (forVal > againstVal) return 'for';
  if (againstVal > forVal) return 'against';
  return 'tie';
}

/** Computes an honest, rules-based side-by-side verdict from recorded turns. */
export function buildDebateVerdict(records: readonly DebateTurnRecord[]): DebateVerdict {
  const f = summarizeSide(records, 'for');
  const a = summarizeSide(records, 'against');
  return {
    forAvgScore: f.avgScore,
    againstAvgScore: a.avgScore,
    forWpm: f.avgWpm,
    againstWpm: a.avgWpm,
    forFillers: f.fillers,
    againstFillers: a.fillers,
    forWords: f.words,
    againstWords: a.words,
    clearerPace: pickLowerWinner(Math.abs(f.avgWpm - IDEAL_WPM), Math.abs(a.avgWpm - IDEAL_WPM)),
    fewerFillers: pickLowerWinner(f.fillers, a.fillers),
    higherClarity: pickHigherWinner(f.clarity, a.clarity),
  };
}
