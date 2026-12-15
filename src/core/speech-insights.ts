/**
 * @module core/speech-insights
 * Pure analytics for the Speak Booth result card: 5-second pace timeline across
 * 30 seconds (target band 120-160 WPM), pause markers (> 1.5 s), and deltas vs
 * the speaker's previous Stage Ladder attempt.
 */

/** One 5-second bucket of the 30-second speaking timeline. */
export interface PaceWindow {
  readonly label: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly wpm: number;
}

/** A detected hesitation pause longer than 1.5 seconds. */
export interface PauseMarker {
  readonly atSec: number;
  readonly durationSec: number;
}

/** Numeric comparison against the speaker's immediately preceding attempt. */
export interface AttemptDeltas {
  readonly scoreDelta: number;
  readonly wpmDelta: number;
  readonly fillerDelta: number | null;
}

/** Snapshot of metrics needed to compute attempt-over-attempt deltas. */
export interface AttemptSummary {
  readonly score: number;
  readonly wpm: number;
  readonly fillers?: number;
}

const WINDOW_SEC = 5;
const TOTAL_WINDOWS = 6;
const PAUSE_THRESHOLD_SEC = 1.5;

/**
 * Computes WPM across six 5-second windows (`0-5s` .. `25-30s`).
 * Uses per-word timestamps (seconds from start) when available, or distributes
 * words evenly across `durationSec` for typed attempts.
 */
export function buildPaceTimeline(
  wordCount: number,
  durationSec: number,
  wordTimestampsSec?: readonly number[],
): readonly PaceWindow[] {
  const counts = new Array<number>(TOTAL_WINDOWS).fill(0);
  if (wordTimestampsSec && wordTimestampsSec.length > 0) {
    for (const t of wordTimestampsSec) {
      const idx = Math.min(TOTAL_WINDOWS - 1, Math.max(0, Math.floor(t / WINDOW_SEC)));
      counts[idx] = (counts[idx] ?? 0) + 1;
    }
  } else if (wordCount > 0) {
    const activeSec = Math.max(1, Math.min(30, durationSec));
    const step = activeSec / wordCount;
    for (let i = 0; i < wordCount; i += 1) {
      const idx = Math.min(TOTAL_WINDOWS - 1, Math.floor((i * step) / WINDOW_SEC));
      counts[idx] = (counts[idx] ?? 0) + 1;
    }
  }

  return counts.map((c, idx) => ({
    label: `${String(idx * WINDOW_SEC)}-${String((idx + 1) * WINDOW_SEC)}s`,
    startSec: idx * WINDOW_SEC,
    endSec: (idx + 1) * WINDOW_SEC,
    wpm: Math.round((c / WINDOW_SEC) * 60),
  }));
}

/** Detects gaps strictly greater than 1.5 seconds between consecutive word timestamps. */
export function detectPauseMarkers(wordTimestampsSec: readonly number[]): readonly PauseMarker[] {
  if (wordTimestampsSec.length < 2) return [];
  const pauses: PauseMarker[] = [];
  for (let i = 1; i < wordTimestampsSec.length; i += 1) {
    const prev = wordTimestampsSec[i - 1] ?? 0;
    const curr = wordTimestampsSec[i] ?? 0;
    const gap = curr - prev;
    if (gap > PAUSE_THRESHOLD_SEC) {
      pauses.push({
        atSec: Math.round(prev * 10) / 10,
        durationSec: Math.round(gap * 10) / 10,
      });
    }
  }
  return pauses;
}

/** Computes signed deltas (`current - previous`) against the speaker's last attempt. */
export function computeAttemptDeltas(
  current: AttemptSummary,
  previous: AttemptSummary | null | undefined,
): AttemptDeltas | null {
  if (!previous) return null;
  const fillerDelta =
    current.fillers !== undefined && previous.fillers !== undefined
      ? current.fillers - previous.fillers
      : null;
  return {
    scoreDelta: current.score - previous.score,
    wpmDelta: current.wpm - previous.wpm,
    fillerDelta,
  };
}

/** Formats a signed numeric delta (`+6`, `-2`, `0`) for display. */
export function formatSignedDelta(value: number): string {
  if (value > 0) return `+${String(value)}`;
  return String(value);
}
