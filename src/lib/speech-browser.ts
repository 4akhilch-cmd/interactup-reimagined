/**
 * @module lib/speech-browser
 * Thin, defensive adapters around browser Web Speech API, Web Audio AnalyserNode
 * and Web Share / Clipboard APIs so Speak Booth degrades gracefully everywhere.
 */

/** Minimal Web Speech API result alternative shape. */
export interface SpeechAlternativeLike {
  readonly transcript: string;
}

/** Minimal Web Speech API result item shape. */
export interface SpeechResultItemLike {
  readonly length: number;
  readonly isFinal?: boolean;
  [index: number]: SpeechAlternativeLike | undefined;
}

/** Minimal Web Speech API `result` event shape. */
export interface SpeechResultEventLike {
  readonly results: {
    readonly length: number;
    [index: number]: SpeechResultItemLike | undefined;
  };
}

/** Minimal Web Speech API `error` event shape. */
export interface SpeechErrorEventLike {
  readonly error: string;
}

/** Minimal Web Speech API recognition instance surface. */
export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEventLike) => void) | null;
  onerror: ((event: SpeechErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

/** Constructor for a browser SpeechRecognition instance. */
export type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/** Handle returned by {@link startMicMeter} to release the microphone stream. */
export interface MicMeterHandle {
  readonly stop: () => void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

const BAR_COUNT = 8;
const IDLE_LEVEL = 0.14;

/** Default resting bar heights for the mic visualiser. */
export const IDLE_MIC_LEVELS: readonly number[] = Array.from(
  { length: BAR_COUNT },
  () => IDLE_LEVEL,
);

/** Returns the browser's SpeechRecognition constructor, or `null` if unsupported. */
export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as SpeechWindow;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

/** Joins all transcript alternatives from a Web Speech `result` event. */
export function extractTranscriptFromEvent(event: SpeechResultEventLike): string {
  const parts: string[] = [];
  for (const item of Array.from(event.results)) {
    const alt = item?.[0];
    if (alt?.transcript) parts.push(alt.transcript.trim());
  }
  return parts.join(' ').trim();
}

/** Computes 8 normalised bar levels from a frequency bin array. */
function sampleBars(data: Uint8Array): readonly number[] {
  const step = Math.max(1, Math.floor(data.length / BAR_COUNT));
  const levels: number[] = [];
  for (let i = 0; i < BAR_COUNT; i += 1) {
    const raw = data[i * step] ?? 0;
    levels.push(Math.max(IDLE_LEVEL, Math.min(1, raw / 200)));
  }
  return levels;
}

/**
 * Starts a local Web Audio `AnalyserNode` meter. Audio never leaves the browser.
 * @param onLevels - Callback receiving 8 normalised amplitudes on each animation frame.
 * @returns A handle to stop the stream, or `null` if mic/audio is unavailable.
 */
export async function startMicMeter(
  onLevels: (levels: readonly number[]) => void,
): Promise<MicMeterHandle | null> {
  const mediaDevices = navigator.mediaDevices as MediaDevices | undefined;
  if (!mediaDevices || typeof AudioContext === 'undefined') {
    return null;
  }
  try {
    const stream = await mediaDevices.getUserMedia({ audio: true });
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    source.connect(analyser);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    let rafId = 0;
    let active = true;

    const tick = (): void => {
      if (!active) return;
      analyser.getByteFrequencyData(bins);
      onLevels(sampleBars(bins));
      rafId = window.requestAnimationFrame(tick);
    };
    tick();

    return {
      stop: () => {
        active = false;
        window.cancelAnimationFrame(rafId);
        for (const track of stream.getTracks()) track.stop();
        void ctx.close();
      },
    };
  } catch {
    return null;
  }
}

/** Triggers a subtle haptic pulse on supported phones without throwing elsewhere. */
export function triggerHaptic(durationMs = 20): void {
  const nav = navigator as Navigator & { vibrate?: (pattern: number) => boolean };
  if (typeof nav.vibrate === 'function') {
    nav.vibrate(durationMs);
  }
}

/**
 * Shares text via the Web Share API or falls back to the Clipboard API.
 * @param text - Plain-text summary to share or copy.
 * @returns Which channel succeeded, or `'unavailable'`.
 */
export async function shareOrCopy(text: string): Promise<'shared' | 'copied' | 'unavailable'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'InteractUp Speak Booth', text });
      return 'shared';
    } catch {
      // Fall through to clipboard if the user cancels or share fails.
    }
  }
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (clipboard) {
    try {
      await clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'unavailable';
    }
  }
  return 'unavailable';
}
