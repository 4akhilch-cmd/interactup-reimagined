/**
 * @module hooks/useSpeechSession
 * State machine for the Speak Booth: language selection, topic shuffle, 3-2-1 countdown,
 * 30 s live speech capture, typed fallback, 25-second mic-free sample playback, and scoring.
 */
import { useCallback, useEffect, useMemo, useReducer, type Dispatch } from 'react';
import { persistBoothLang, type BoothLangCode } from '../core/booth-lang';
import { FALLBACK_REASON, SOLO_SAMPLE_SPEECH } from '../core/sample-speech';
import { scoreSpeech, type SpeechScore } from '../core/speech-score';
import type { SpeakTopic } from '../core/topics';
import { weekTopic } from '../core/weekly-stage';
import { getSpeechRecognitionCtor, IDLE_MIC_LEVELS, triggerHaptic } from '../lib/speech-browser';
import {
  boothReducer,
  createInitialBoothData,
  prefersInstantSample,
  scoreSoloSample,
  useSamplePlayback,
  type BoothAction,
  type BoothData,
  type BoothPhase,
} from './useSamplePlayback';
import { useSpeechCapture, type CaptureControl } from './useSpeechCapture';

export type { BoothPhase };

/** Public state and actions exposed by {@link useSpeechSession}. */
export interface SpeechSessionState extends BoothData {
  readonly totalSeconds: number;
  readonly speechSupported: boolean;
  readonly setLang: (code: BoothLangCode) => void;
  readonly shuffleTopic: () => void;
  readonly selectWeeklyStage: (topic: SpeakTopic, weekNumber: number) => void;
  readonly runSample: () => void;
  readonly startVoice: () => void;
  readonly stopRecording: () => void;
  readonly openTypedMode: () => void;
  readonly submitTyped: (text: string, elapsedSeconds: number) => void;
  readonly reset: () => void;
}

const COUNTDOWN_START = 3;
const SPEAK_DURATION_SECONDS = 30;
const TICK_MS = 1000;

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
    patch({ score, isSample: false, phase: 'result' });
  };
  const beginRecording = (): void => {
    patch({ transcript: '', notice: null, isSample: false, secondsLeft: SPEAK_DURATION_SECONDS });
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

function startSampleAction(patch: (data: Partial<BoothData>) => void): void {
  const weekly = weekTopic();
  const base = {
    lang: 'en-IN' as BoothLangCode,
    topic: weekly.topic,
    weeklyStageWeek: weekly.weekNumber,
    isSample: true,
    notice: null,
  };
  if (prefersInstantSample()) {
    patch({
      ...base,
      transcript: SOLO_SAMPLE_SPEECH.transcript,
      micLevels: IDLE_MIC_LEVELS,
      score: scoreSoloSample(),
      phase: 'result',
    });
    return;
  }
  patch({ ...base, transcript: '', secondsLeft: 25, score: null, phase: 'sampling' });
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
    runSample: (): void => {
      stop();
      startSampleAction(patch);
    },
    openTypedMode: (): void => {
      stop();
      patch({ phase: 'typing', isSample: false, score: null, transcript: '' });
    },
    reset: (): void => {
      stop();
      patch({ phase: 'idle', isSample: false, score: null, transcript: '', notice: null });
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
      if (!getSpeechRecognitionCtor()) {
        patch({ phase: 'typing', isSample: false, notice: FALLBACK_REASON });
        return;
      }
      patch({
        score: null,
        notice: null,
        isSample: false,
        countdown: COUNTDOWN_START,
        phase: 'countdown',
      });
    },
    setLang: (code: BoothLangCode): void => {
      persistBoothLang(code);
      patch({ lang: code });
    },
    submitTyped: (text: string, elapsed: number): void => {
      const score = scoreSpeech({ transcript: text, durationSeconds: Math.max(1, elapsed), lang });
      patch({ transcript: text, isSample: false, score, phase: 'result' });
    },
  };
}

/** Manages the Speak Booth lifecycle, selected language, timers, mic-free sample playback, and speech handles. */
export function useSpeechSession(): SpeechSessionState {
  const [state, dispatch] = useReducer(boothReducer, undefined, createInitialBoothData);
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
  const onSampleTick = useCallback(
    (transcript: string, micLevels: readonly number[], secondsLeft: number) => {
      dispatch({ type: 'patch', data: { transcript, micLevels, secondsLeft } });
    },
    [],
  );
  const onSampleDone = useCallback((transcript: string, score: SpeechScore) => {
    dispatch({
      type: 'patch',
      data: { transcript, micLevels: IDLE_MIC_LEVELS, score, phase: 'result' },
    });
  }, []);
  useTickTimer(state.phase === 'countdown', state.countdown, tickCd, actions.beginRecording);
  useTickTimer(state.phase === 'recording', state.secondsLeft, tickRec, actions.stopRecording);
  useSamplePlayback(state.phase === 'sampling', onSampleTick, onSampleDone);
  return {
    ...state,
    totalSeconds: SPEAK_DURATION_SECONDS,
    speechSupported: getSpeechRecognitionCtor() !== null,
    ...actions,
  };
}
