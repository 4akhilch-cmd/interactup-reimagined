/**
 * @module hooks/useSpeechCapture
 * Manages Web Speech API recognition and Web Audio mic metering handles.
 */
import { useCallback, useEffect, useRef } from 'react';
import type { BoothLangCode } from '../core/booth-lang';
import {
  extractTranscriptFromEvent,
  getSpeechRecognitionCtor,
  IDLE_MIC_LEVELS,
  startMicMeter,
  type MicMeterHandle,
  type SpeechRecognitionLike,
} from '../lib/speech-browser';

/** Callbacks supplied when starting a capture session. */
export interface CaptureCallbacks {
  readonly lang: BoothLangCode;
  readonly onTranscript: (text: string) => void;
  readonly onLevels: (levels: readonly number[]) => void;
  readonly onFallback: (message: string) => void;
}

/** Snapshot returned when capture ends. */
export interface CaptureSummary {
  readonly transcript: string;
  readonly elapsed: number;
  readonly pause: number;
}

/** Control surface returned by {@link useSpeechCapture}. */
export interface CaptureControl {
  readonly start: (callbacks: CaptureCallbacks) => boolean;
  readonly stop: (onLevels: (levels: readonly number[]) => void) => CaptureSummary;
}

interface CaptureRefs {
  rec: SpeechRecognitionLike | null;
  meter: MicMeterHandle | null;
  transcript: string;
  startedAt: number;
  lastWordAt: number;
  pause: number;
}

const MAX_DURATION_SECONDS = 30;

/** Releases active recognition and microphone handles safely. */
function releaseHandles(refs: CaptureRefs): void {
  if (refs.rec) {
    refs.rec.onresult = null;
    refs.rec.onerror = null;
    refs.rec.onend = null;
    try {
      refs.rec.stop();
    } catch {
      // Ignore already-stopped recognition instances.
    }
    refs.rec = null;
  }
  if (refs.meter) {
    refs.meter.stop();
    refs.meter = null;
  }
}

/** Launches browser SpeechRecognition and Web Audio mic metering into `refs`. */
function launchCapture(refs: CaptureRefs, callbacks: CaptureCallbacks): boolean {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onFallback('Voice capture is unavailable in this browser. Type your response below.');
    return false;
  }
  const now = Date.now();
  Object.assign(refs, { transcript: '', startedAt: now, lastWordAt: now, pause: 0 });
  const rec = new Ctor();
  rec.lang = callbacks.lang;
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (event) => {
    const ts = Date.now();
    refs.pause = Math.max(refs.pause, (ts - refs.lastWordAt) / 1000);
    refs.lastWordAt = ts;
    refs.transcript = extractTranscriptFromEvent(event);
    callbacks.onTranscript(refs.transcript);
  };
  rec.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      releaseHandles(refs);
      callbacks.onLevels(IDLE_MIC_LEVELS);
      callbacks.onFallback('Microphone permission was denied — switch to typed mode below.');
    }
  };
  refs.rec = rec;
  try {
    rec.start();
  } catch {
    callbacks.onFallback('Could not start voice capture — switch to typed mode below.');
    return false;
  }
  void startMicMeter(callbacks.onLevels).then((handle) => {
    refs.meter = handle;
  });
  return true;
}

/**
 * Provides imperative start/stop controls for browser speech capture and mic metering.
 * @returns Start and stop handles.
 */
export function useSpeechCapture(): CaptureControl {
  const refs = useRef<CaptureRefs>({
    rec: null,
    meter: null,
    transcript: '',
    startedAt: 0,
    lastWordAt: 0,
    pause: 0,
  });

  const stop = useCallback((onLevels: (levels: readonly number[]) => void): CaptureSummary => {
    releaseHandles(refs.current);
    onLevels(IDLE_MIC_LEVELS);
    const { transcript, startedAt, pause } = refs.current;
    const elapsed = Math.max(1, (Date.now() - startedAt) / 1000);
    return { transcript, elapsed: Math.min(MAX_DURATION_SECONDS, elapsed), pause };
  }, []);

  const start = useCallback((cb: CaptureCallbacks) => launchCapture(refs.current, cb), []);

  useEffect(() => {
    const current = refs.current;
    return () => {
      releaseHandles(current);
    };
  }, []);

  return { start, stop };
}
