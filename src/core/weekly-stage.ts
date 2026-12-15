/**
 * @module core/weekly-stage
 * Deterministic "This week's stage" weekly Speak Booth ritual anchored to
 * ISO-8601 week boundaries in India Standard Time (UTC+05:30). Zero server state.
 */
import { SPEAK_TOPICS, type SpeakTopic } from './topics';

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MIN_MS = 60_000;

/** Resolved weekly stage metadata for a given date in IST. */
export interface WeeklyStageInfo {
  readonly isoYear: number;
  readonly weekNumber: number;
  readonly label: string;
  readonly topic: SpeakTopic;
}

/**
 * Computes the ISO-8601 week year and week number (1–53) for `date` in IST (UTC+05:30).
 * @param date Reference instant (defaults to now).
 * @returns The ISO week year and week number.
 */
export function getIsoWeekIst(date: Date = new Date()): {
  readonly isoYear: number;
  readonly weekNumber: number;
} {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const day = ist.getUTCDay() || 7;
  const thursday = new Date(
    Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 4 - day),
  );
  const isoYear = thursday.getUTCFullYear();
  const yearStart = Date.UTC(isoYear, 0, 1);
  const weekNumber = Math.ceil(((thursday.getTime() - yearStart) / DAY_MS + 1) / 7);
  return { isoYear, weekNumber };
}

/**
 * Deterministically picks the shared Speak Booth topic for the ISO week of `date` in IST.
 * Everyone visiting during the same Monday–Sunday IST week receives the same topic.
 * @param date Reference instant (defaults to now).
 * @returns The weekly stage info including real ISO week number and topic.
 */
export function weekTopic(date: Date = new Date()): WeeklyStageInfo {
  const { isoYear, weekNumber } = getIsoWeekIst(date);
  const seed = isoYear * 53 + weekNumber;
  const idx = ((seed % SPEAK_TOPICS.length) + SPEAK_TOPICS.length) % SPEAK_TOPICS.length;
  const topic = SPEAK_TOPICS[idx] ?? SPEAK_TOPICS[0];
  return {
    isoYear,
    weekNumber,
    label: `Week ${String(weekNumber)} stage`,
    topic: topic ?? {
      id: 'stage-1',
      category: 'Stage & Fear',
      prompt: 'Start before you feel ready.',
    },
  };
}

/**
 * Returns milliseconds remaining from `date` until Sunday 23:59:59.999 IST of the current ISO week.
 * @param date Reference instant (defaults to now).
 * @returns Remaining milliseconds (>= 0).
 */
export function msUntilSundayEndIst(date: Date = new Date()): number {
  const istMs = date.getTime() + IST_OFFSET_MS;
  const ist = new Date(istMs);
  const day = ist.getUTCDay() || 7;
  const daysLeft = 7 - day;
  const sundayEndIstMs = Date.UTC(
    ist.getUTCFullYear(),
    ist.getUTCMonth(),
    ist.getUTCDate() + daysLeft,
    23,
    59,
    59,
    999,
  );
  return Math.max(0, sundayEndIstMs - istMs);
}

/**
 * Formats a countdown duration in milliseconds as a concise `Xd Xh Xm` string.
 * @param ms Milliseconds remaining.
 * @returns Human-readable countdown string.
 */
export function formatWeeklyCountdown(ms: number): string {
  const safe = Math.max(0, ms);
  const days = Math.floor(safe / DAY_MS);
  const hours = Math.floor((safe % DAY_MS) / HOUR_MS);
  const mins = Math.floor((safe % HOUR_MS) / MIN_MS);
  if (days > 0) return `${String(days)}d ${String(hours)}h ${String(mins)}m`;
  if (hours > 0) return `${String(hours)}h ${String(mins)}m`;
  return `${String(Math.max(1, mins))}m`;
}
