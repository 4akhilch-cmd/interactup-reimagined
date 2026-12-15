/**
 * @module core/speech-score
 * Pure, deterministic scoring engine for the InteractUp Speak Booth.
 * Counts words with `Intl.Segmenter` across Indian languages and evaluates pace
 * (WPM), pauses, vocabulary variety and English/Hindi filler cues.
 */
import { resolveBoothLanguage, type BoothLangCode, type FillerSupport } from './booth-lang';
import type { SpeakTopic } from './topics';

/** English filler words and phrases tracked by the Speak Booth. */
export const FILLER_WORDS = [
  'you know',
  'basically',
  'actually',
  'right',
  'like',
  'um',
  'uh',
  'so',
] as const;

/** Hindi filler cue words treated as gentle hints (not hard score deductions). */
export const HINDI_FILLER_HINTS = ['मतलब', 'तो', 'वो', 'अच्छा', 'हाँ'] as const;

const HINDI_HINT_SET = new Set<string>(HINDI_FILLER_HINTS);
const FILLER_REGEX = /\b(you\s+know|basically|actually|right|like|um+|uh+|so)\b/gi;

const IDEAL_WPM_LOW = 115;
const IDEAL_WPM_HIGH = 155;
const TARGET_WORDS_30S = 55;
const MIN_DURATION_SECONDS = 1;
const LONG_PAUSE_THRESHOLD = 3.5;

/** Input to {@link scoreSpeech}. */
export interface SpeechInput {
  readonly transcript: string;
  readonly durationSeconds: number;
  readonly longestPauseSeconds?: number;
  readonly lang?: BoothLangCode;
}

/** A contiguous piece of transcript tagged with whether it is a filler cue. */
export interface TranscriptSegment {
  readonly text: string;
  readonly isFiller: boolean;
}

/** Complete Speak Booth evaluation returned by {@link scoreSpeech}. */
export interface SpeechScore {
  readonly overall: number;
  readonly fluency: number;
  readonly clarity: number;
  readonly confidence: number;
  readonly wpm: number;
  readonly wordCount: number;
  readonly fillerCount: number;
  readonly fillerSupport: FillerSupport;
  readonly uniqueRatio: number;
  readonly longestPauseSeconds: number;
  readonly tips: readonly [string, string];
  readonly segments: readonly TranscriptSegment[];
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Counts and extracts word tokens using `Intl.Segmenter` (`granularity: 'word'`). */
export function tokenizeWords(transcript: string, lang: BoothLangCode = 'en-IN'): string[] {
  if (!transcript.trim()) return [];
  const segmenter = new Intl.Segmenter(lang, { granularity: 'word' });
  const words: string[] = [];
  for (const part of segmenter.segment(transcript)) {
    if (part.isWordLike) words.push(part.segment.toLowerCase());
  }
  return words;
}

function segmentEnglishFillers(transcript: string): readonly TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  let lastIndex = 0;
  FILLER_REGEX.lastIndex = 0;
  let match = FILLER_REGEX.exec(transcript);
  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: transcript.slice(lastIndex, match.index), isFiller: false });
    }
    segments.push({ text: match[0], isFiller: true });
    lastIndex = match.index + match[0].length;
    match = FILLER_REGEX.exec(transcript);
  }
  if (lastIndex < transcript.length) {
    segments.push({ text: transcript.slice(lastIndex), isFiller: false });
  }
  return segments;
}

function segmentHindiHints(transcript: string): readonly TranscriptSegment[] {
  const segmenter = new Intl.Segmenter('hi-IN', { granularity: 'word' });
  const segments: TranscriptSegment[] = [];
  for (const part of segmenter.segment(transcript)) {
    const isFiller = Boolean(part.isWordLike && HINDI_HINT_SET.has(part.segment));
    segments.push({ text: part.segment, isFiller });
  }
  return segments;
}

/**
 * Splits a transcript into plain and filler-highlighted segments for safe JSX rendering.
 * English uses full filler detection, Hindi highlights gentle hints, and other languages
 * preserve the transcript without filler tagging.
 */
export function segmentTranscript(
  transcript: string,
  lang: BoothLangCode = 'en-IN',
): readonly TranscriptSegment[] {
  if (!transcript) return [];
  const support = resolveBoothLanguage(lang).fillerSupport;
  if (support === 'full') return segmentEnglishFillers(transcript);
  if (support === 'hint') return segmentHindiHints(transcript);
  return [{ text: transcript, isFiller: false }];
}

function computeFluency(wpm: number, longestPauseSeconds: number): number {
  let pacePenalty = 0;
  if (wpm < IDEAL_WPM_LOW) pacePenalty = (IDEAL_WPM_LOW - wpm) * 0.75;
  else if (wpm > IDEAL_WPM_HIGH) pacePenalty = (wpm - IDEAL_WPM_HIGH) * 0.65;
  const pausePenalty = Math.max(0, longestPauseSeconds - 2) * 8;
  return clampScore(100 - pacePenalty - pausePenalty);
}

function computeClarity(
  wordCount: number,
  fillerCount: number,
  uniqueRatio: number,
  fillerSupport: FillerSupport,
): number {
  const hardFillers = fillerSupport === 'full' ? fillerCount : 0;
  const fillerPenalty = (hardFillers / wordCount) * 220;
  const varietyBonus = uniqueRatio >= 0.55 ? 8 : (uniqueRatio - 0.55) * 35;
  return clampScore(92 - fillerPenalty + varietyBonus);
}

function computeConfidence(wordCount: number, longestPauseSeconds: number): number {
  const fullness = Math.min(1, wordCount / TARGET_WORDS_30S);
  const pausePenalty = Math.max(0, longestPauseSeconds - 2.5) * 9;
  return clampScore(35 + fullness * 65 - pausePenalty);
}

interface TipMetrics {
  readonly wordCount: number;
  readonly wpm: number;
  readonly fillerCount: number;
  readonly fillerSupport: FillerSupport;
  readonly uniqueRatio: number;
  readonly longestPauseSeconds: number;
}

const DEFAULT_TIP_ONE =
  'Strong natural rhythm — practise varying your vocal pitch on the final takeaway sentence.';
const DEFAULT_TIP_TWO =
  'Join InteractUp Fluency & Weekend Sessions to test this delivery in front of a live peer circle.';

function collectRuleTips(m: TipMetrics): string[] {
  const tips: string[] = [];
  if (m.fillerSupport === 'full' && (m.fillerCount >= 3 || m.fillerCount / m.wordCount > 0.08)) {
    tips.push(
      `Swap your ${String(m.fillerCount)} filler words for a crisp 1-second silent pause — silence sounds confident.`,
    );
  }
  if (m.wpm > IDEAL_WPM_HIGH) {
    tips.push(
      `At ${String(m.wpm)} WPM you are rushing slightly — slow down near 130 WPM so key points land.`,
    );
  } else if (m.wpm < IDEAL_WPM_LOW) {
    tips.push(
      `At ${String(m.wpm)} WPM you can lift your energy — aim for 120–150 WPM with shorter phrases.`,
    );
  }
  if (m.longestPauseSeconds >= LONG_PAUSE_THRESHOLD) {
    tips.push(
      `Your longest pause was ${m.longestPauseSeconds.toFixed(1)}s — use a 3-point structure (claim, example, takeaway) to keep flowing.`,
    );
  }
  if (m.wordCount < 30) {
    tips.push('Develop one concrete example after your opening claim to fill the full 30 seconds.');
  }
  if (m.uniqueRatio < 0.55) {
    tips.push(
      'Vary your verbs and nouns to keep the audience hooked instead of repeating phrases.',
    );
  }
  return tips;
}

function pickTips(m: TipMetrics): readonly [string, string] {
  if (m.wordCount === 0) {
    return [
      'Take a breath and open with a clear one-sentence stance in the first three seconds.',
      'Try typing or speaking at least three short sentences to unlock a full pace analysis.',
    ];
  }
  const tips = collectRuleTips(m);
  return [tips[0] ?? DEFAULT_TIP_ONE, tips[1] ?? DEFAULT_TIP_TWO];
}

function emptySpeechScore(
  longestPauseSeconds: number,
  fillerSupport: FillerSupport,
  segments: readonly TranscriptSegment[],
): SpeechScore {
  return {
    overall: 0,
    fluency: 0,
    clarity: 0,
    confidence: 0,
    wpm: 0,
    wordCount: 0,
    fillerCount: 0,
    fillerSupport,
    uniqueRatio: 0,
    longestPauseSeconds,
    tips: pickTips({
      wordCount: 0,
      wpm: 0,
      fillerCount: 0,
      fillerSupport,
      uniqueRatio: 0,
      longestPauseSeconds,
    }),
    segments,
  };
}

/**
 * Scores a 30-second Speak Booth response across Fluency, Clarity and Confidence.
 * @param input - Transcript text, elapsed duration, optional longest pause, and language code.
 * @returns Overall 0–100 score, sub-scores, highlighted segments and 2 coaching tips.
 */
export function scoreSpeech(input: SpeechInput): SpeechScore {
  const lang = resolveBoothLanguage(input.lang);
  const trimmed = input.transcript.trim();
  const words = tokenizeWords(trimmed, lang.code);
  const wordCount = words.length;
  const duration = Math.max(MIN_DURATION_SECONDS, input.durationSeconds);
  const longestPauseSeconds = Math.max(0, input.longestPauseSeconds ?? 0);
  const segments = segmentTranscript(trimmed, lang.code);
  if (wordCount === 0) return emptySpeechScore(longestPauseSeconds, lang.fillerSupport, segments);

  const fillerCount = segments.filter((s) => s.isFiller).length;
  const uniqueRatio = new Set(words).size / wordCount;
  const wpm = Math.round((wordCount / duration) * 60);
  const fluency = computeFluency(wpm, longestPauseSeconds);
  const clarity = computeClarity(wordCount, fillerCount, uniqueRatio, lang.fillerSupport);
  const confidence = computeConfidence(wordCount, longestPauseSeconds);
  const overall = clampScore(fluency * 0.4 + clarity * 0.35 + confidence * 0.25);

  return {
    overall,
    fluency,
    clarity,
    confidence,
    wpm,
    wordCount,
    fillerCount,
    fillerSupport: lang.fillerSupport,
    uniqueRatio: Math.round(uniqueRatio * 100) / 100,
    longestPauseSeconds: Math.round(longestPauseSeconds * 10) / 10,
    tips: pickTips({
      wordCount,
      wpm,
      fillerCount,
      fillerSupport: lang.fillerSupport,
      uniqueRatio,
      longestPauseSeconds,
    }),
    segments,
  };
}

/** Builds a concise shareable summary for the Web Share API or clipboard. */
export function formatShareText(topic: SpeakTopic, score: SpeechScore): string {
  const fillerBit =
    score.fillerSupport === 'none' ? '' : ` · Fillers: ${String(score.fillerCount)}`;
  return [
    `I scored ${String(score.overall)}/100 in the InteractUp Speak Booth!`,
    `Topic: "${topic.prompt}"`,
    `Pace: ${String(score.wpm)} WPM${fillerBit} · Fluency ${String(score.fluency)} · Clarity ${String(score.clarity)} · Confidence ${String(score.confidence)}`,
    'Try the 30-second impromptu challenge on InteractUp.',
  ].join('\n');
}
