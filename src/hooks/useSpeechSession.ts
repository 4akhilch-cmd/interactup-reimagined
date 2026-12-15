/**
 * @module hooks/useSpeechSession
 * State machine for the Speak Booth: language selection, topic shuffle, 3-2-1 countdown,
 * 30 s live speech capture, typed fallback and rule-based scoring.
 */
import { useCallback, useEffect, useMemo, useReducer, type Dispatch } from 'react';
import { detectDefaultBoothLang, persistBoothLang, type BoothLangCode } from '../core/booth-lang';
import { scoreSpeech, type SpeechScore } from '../core/speech-score';
import { pickRandomTopic, type SpeakTopic } from '../core/topics';
import { getSpeechRecognitionCtor, IDLE_MIC_LEVELS, triggerHaptic } from '../lib/speech-browser';
import { useSpeechCapture, type CaptureControl } from './useSpeechCapture';

/** Current step of a Speak Booth attempt. */
export type BoothPhase = 'idle' | 'countdown' | 'recording' | 'typing' | 'result';

/** Public state and actions exposed by {@link useSpeechSession}. */
export interface SpeechSessionState {
  readonly phase: BoothPhase;
  readonly lang: BoothLangCode;
  readonly topic: SpeakTopic;
  readonly weeklyStageWeek: number | null;
  readonly countdown: number;
  readonly secondsLeft: number;
  readonly totalSeconds: number;
  readonly transcript: string;
  readonly micLevels: readonly number[];
  readonly notice: string | null;
  readonly score: SpeechScore | null;
  readonly speechSupported: boolean;
  readonly setLang: (code: BoothLangCode) => void;
  readonly shuffleTopic: () => void;
  readonly selectWeeklyStage: (topic: SpeakTopic, weekNumber: number) => void;
  readonly startVoice: () => void;
  readonly stopRecording: () => void;
  readonly openTypedMode: () => void;
  readonly submitTyped: (text: string, elapsedSeconds: number) => void;
  readonly reset: () => void;
}

const COUNTDOWN_START = 3;
const SPEAK_DURATION_SECONDS = 30;
const TICK_MS = 1000;

interface BoothData {
  readonly phase: BoothPhase;
  readonly lang: BoothLangCode;
  readonly topic: SpeakTopic;
  readonly weeklyStageWeek: number | null;
  readonly countdown: number;
  readonly secondsLeft: number;
  readonly transcript: string;
  readonly micLevels: readonly number[];
  readonly notice: string | null;
  readonly score: SpeechScore | null;
}

type BoothAction =
  | { readonly type: 'patch'; readonly data: Partial<BoothData> }
  | { readonly type: 'tick_countdown' }
  | { readonly type: 'tick_recording' }
  | { readonly type: 'shuffle' }
  | { readonly type: 'weekly'; readonly topic: SpeakTopic; readonly weekNumber: number };

function createInitialState(): BoothData {
  return {
    phase: 'idle',
    lang: detectDefaultBoothLang(),
    topic: pickRandomTopic(),
    weeklyStageWeek: null,
    countdown: COUNTDOWN_START,
    secondsLeft: SPEAK_DURATION_SECONDS,
    transcript: '',
    micLevels: IDLE_MIC_LEVELS,
    notice: null,
    score: null,
  };
}

function boothReducer(state: BoothData, action: BoothAction): BoothData {
  switch (action.type) {
    case 'patch':
      return { ...state, ...action.data };
    case 'tick_countdown':
      return { ...state, countdown: state.countdown - 1 };
    case 'tick_recording':
      return { ...state, secondsLeft: state.secondsLeft - 1 };
    case 'shuffle':
      return {
        ...state,
        topic: pickRandomTopic(state.topic.id),
        weeklyStageWeek: null,
        phase: 'idle',
        transcript: '',
        notice: null,
        score: null,
      };
    case 'weekly':
      return {
        ...state,
        topic: action.topic,
        weeklyStageWeek: action.weekNumber,
        phase: 'idle',
        transcript: '',
        notice: null,
        score: null,
      };
  }
}

function useTickTimer(
  active: boolean,
  value: number,
  onTick: () => void,
  onZero: () => void,
): void {
  useEffect(() => {
    if (!active) return;
    if (value <= 0) {
      onZero();
      return;
    }
    const id = window.setTimeout(onTick, TICK_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [active, value, onTick, onZero]);
}

function buildCaptureActions(
  patch: (data: Partial<BoothData>) => void,
  capture: CaptureControl,
  lang: BoothLangCode,
) {
  const setLevels = (micLevels: readonly number[]): void => {
    patch({ micLevels });
  };
  const stopRecording = (): void => {
    triggerHaptic();
    const res = capture.stop(setLevels);
    const score = scoreSpeech({
      transcript: res.transcript,
      durationSeconds: res.elapsed,
      longestPauseSeconds: res.pause,
      lang,
    });
    patch({ score, phase: 'result' });
  };
  const beginRecording = (): void => {
    patch({ transcript: '', notice: null, secondsLeft: SPEAK_DURATION_SECONDS });
    const ok = capture.start({
      lang,
      onTranscript: (transcript) => {
        patch({ transcript });
      },
      onLevels: setLevels,
      onFallback: (notice) => {
        patch({ notice, phase: 'typing' });
      },
    });
    if (ok) {
      triggerHaptic();
      patch({ phase: 'recording' });
    }
  };
  return { setLevels, stopRecording, beginRecording };
}

const NO_SPEECH_NOTICE =
  'Web Speech API is unavailable here — voice works best in Chrome / Edge / Android. Type your response in any language below!';

function startVoiceAction(patch: (data: Partial<BoothData>) => void): void {
  if (!getSpeechRecognitionCtor()) {
    patch({ phase: 'typing', notice: NO_SPEECH_NOTICE });
    return;
  }
  patch({ score: null, notice: null, countdown: COUNTDOWN_START, phase: 'countdown' });
}

function buildResetActions(
  dispatch: Dispatch<BoothAction>,
  stop: () => void,
  patch: (data: Partial<BoothData>) => void,
) {
  return {
    shuffleTopic: (): void => {
      stop();
      dispatch({ type: 'shuffle' });
    },
    selectWeeklyStage: (topic: SpeakTopic, weekNumber: number): void => {
      stop();
      dispatch({ type: 'weekly', topic, weekNumber });
    },
    openTypedMode: (): void => {
      stop();
      patch({ phase: 'typing', score: null, transcript: '' });
    },
    reset: (): void => {
      stop();
      patch({ phase: 'idle', score: null, transcript: '', notice: null });
    },
  };
}

function buildSessionActions(
  dispatch: Dispatch<BoothAction>,
  capture: CaptureControl,
  lang: BoothLangCode,
) {
  const patch = (data: Partial<BoothData>): void => {
    dispatch({ type: 'patch', data });
  };
  const { setLevels, stopRecording, beginRecording } = buildCaptureActions(patch, capture, lang);
  const stop = (): void => {
    capture.stop(setLevels);
  };
  return {
    stopRecording,
    beginRecording,
    ...buildResetActions(dispatch, stop, patch),
    startVoice: (): void => {
      startVoiceAction(patch);
    },
    setLang: (code: BoothLangCode): void => {
      persistBoothLang(code);
      patch({ lang: code });
    },
    submitTyped: (text: string, elapsed: number): void => {
      const score = scoreSpeech({ transcript: text, durationSeconds: Math.max(1, elapsed), lang });
      patch({ transcript: text, score, phase: 'result' });
    },
  };
}

/**
 * Manages the Speak Booth lifecycle, selected language, timers and browser speech/audio handles.
 * @returns Session state and controls.
 */
export function useSpeechSession(): SpeechSessionState {
  const [state, dispatch] = useReducer(boothReducer, undefined, createInitialState);
  const capture = useSpeechCapture();
  const actions = useMemo(
    () => buildSessionActions(dispatch, capture, state.lang),
    [capture, state.lang],
  );

  const tickCd = useCallback(() => {
    dispatch({ type: 'tick_countdown' });
  }, []);
  const tickRec = useCallback(() => {
    dispatch({ type: 'tick_recording' });
  }, []);

  useTickTimer(state.phase === 'countdown', state.countdown, tickCd, actions.beginRecording);
  useTickTimer(state.phase === 'recording', state.secondsLeft, tickRec, actions.stopRecording);

  return {
    ...state,
    totalSeconds: SPEAK_DURATION_SECONDS,
    speechSupported: getSpeechRecognitionCtor() !== null,
    setLang: actions.setLang,
    shuffleTopic: actions.shuffleTopic,
    selectWeeklyStage: actions.selectWeeklyStage,
    startVoice: actions.startVoice,
    stopRecording: actions.stopRecording,
    openTypedMode: actions.openTypedMode,
    submitTyped: actions.submitTyped,
    reset: actions.reset,
  };
}
