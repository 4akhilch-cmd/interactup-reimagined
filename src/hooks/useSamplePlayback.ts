/**
 * @module hooks/useSamplePlayback
 * Drives the 3-second word-by-word playback of the 25-second mic-free sample
 * speech (instant when reduced motion is active).
 */
import { useEffect } from 'react';
import { isReducedMotion } from '../components/motionPrefs';
import { detectDefaultBoothLang, type BoothLangCode } from '../core/booth-lang';
import { SOLO_SAMPLE_SPEECH } from '../core/sample-speech';
import { scoreSpeech, type SpeechScore } from '../core/speech-score';
import { pickRandomTopic, type SpeakTopic } from '../core/topics';
import { IDLE_MIC_LEVELS } from '../lib/speech-browser';

/** Current step of a Speak Booth attempt. */
export type BoothPhase = 'idle' | 'countdown' | 'recording' | 'sampling' | 'typing' | 'result';

/** Internal state of the Speak Booth reducer. */
export interface BoothData {
  readonly phase: BoothPhase;
  readonly lang: BoothLangCode;
  readonly topic: SpeakTopic;
  readonly weeklyStageWeek: number | null;
  readonly isSample: boolean;
  readonly countdown: number;
  readonly secondsLeft: number;
  readonly transcript: string;
  readonly micLevels: readonly number[];
  readonly notice: string | null;
  readonly score: SpeechScore | null;
}

/** Reducer actions for the Speak Booth state machine. */
export type BoothAction =
  | { readonly type: 'patch'; readonly data: Partial<BoothData> }
  | { readonly type: 'tick_countdown' }
  | { readonly type: 'tick_recording' }
  | { readonly type: 'shuffle' }
  | { readonly type: 'weekly'; readonly topic: SpeakTopic; readonly weekNumber: number };

/** Creates the initial Speak Booth state. */
export function createInitialBoothData(): BoothData {
  return {
    phase: 'idle',
    lang: detectDefaultBoothLang(),
    topic: pickRandomTopic(),
    weeklyStageWeek: null,
    isSample: false,
    countdown: 3,
    secondsLeft: 30,
    transcript: '',
    micLevels: IDLE_MIC_LEVELS,
    notice: null,
    score: null,
  };
}

/** Pure reducer for Speak Booth state transitions. */
export function boothReducer(state: BoothData, action: BoothAction): BoothData {
  if (action.type === 'patch') return { ...state, ...action.data };
  if (action.type === 'tick_countdown') return { ...state, countdown: state.countdown - 1 };
  if (action.type === 'tick_recording') return { ...state, secondsLeft: state.secondsLeft - 1 };
  const resetFields = {
    isSample: false,
    phase: 'idle' as const,
    transcript: '',
    notice: null,
    score: null,
  };
  if (action.type === 'shuffle') {
    return {
      ...state,
      ...resetFields,
      topic: pickRandomTopic(state.topic.id),
      weeklyStageWeek: null,
    };
  }
  return { ...state, ...resetFields, topic: action.topic, weeklyStageWeek: action.weekNumber };
}

const SAMPLE_WORDS = SOLO_SAMPLE_SPEECH.transcript.split(/\s+/);
const SAMPLE_STEP_MS = Math.max(25, Math.round(3000 / SAMPLE_WORDS.length));

/** Returns true when OS reduced motion or comfort-panel reduced motion is active. */
export function prefersInstantSample(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset['motion'] === 'reduce') {
    return true;
  }
  return isReducedMotion();
}

/** Scores the realistic 25-second sample speech with its 3.4 s pause. */
export function scoreSoloSample(): SpeechScore {
  return scoreSpeech({
    transcript: SOLO_SAMPLE_SPEECH.transcript,
    durationSeconds: SOLO_SAMPLE_SPEECH.durationSeconds,
    longestPauseSeconds: SOLO_SAMPLE_SPEECH.longestPauseSeconds,
    lang: 'en-IN',
  });
}

/** Streams sample words over ~3 seconds, then calls `onComplete` with the scored result. */
export function useSamplePlayback(
  active: boolean,
  onTick: (transcript: string, micLevels: readonly number[], secondsLeft: number) => void,
  onComplete: (transcript: string, score: SpeechScore) => void,
): void {
  useEffect(() => {
    if (!active) return;
    let index = 0;
    const id = window.setInterval(() => {
      index += 1;
      if (index >= SAMPLE_WORDS.length) {
        window.clearInterval(id);
        onComplete(SOLO_SAMPLE_SPEECH.transcript, scoreSoloSample());
        return;
      }
      const wave = IDLE_MIC_LEVELS.map((_, i) => 0.25 + ((index + i * 3) % 7) * 0.1);
      const left = Math.max(1, 25 - Math.round((index / SAMPLE_WORDS.length) * 25));
      onTick(SAMPLE_WORDS.slice(0, index).join(' '), wave, left);
    }, SAMPLE_STEP_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [active, onTick, onComplete]);
}
