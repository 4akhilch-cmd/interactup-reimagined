/**
 * @module core/stage-ladder
 * Local-only 30-day Speak Booth practice log ("Stage Ladder") stored in
 * `localStorage` (`iu-stage-ladder`). Zero server storage, zero PII.
 */
import type { BoothLangCode } from './booth-lang';

/** LocalStorage key for the 30-day Stage Ladder history. */
export const STAGE_LADDER_STORAGE_KEY = 'iu-stage-ladder';

/** Milestone rungs for consecutive speaking days. */
export const LADDER_RUNGS = [
  { days: 3, label: '3-day' },
  { days: 7, label: '7-day' },
  { days: 14, label: '14-day' },
  { days: 30, label: '30-day' },
] as const;

/** One saved Speak Booth attempt (date in `YYYY-MM-DD`, no PII). */
export interface LadderEntry {
  readonly date: string;
  readonly score: number;
  readonly wpm: number;
  readonly lang: BoothLangCode;
  readonly fillers?: number;
}

/** One cell of the 30-day Stage Ladder grid. */
export interface LadderDayCell {
  readonly date: string;
  readonly active: boolean;
  readonly bestScore: number;
}

/** Aggregated 30-day Stage Ladder snapshot. */
export interface StageLadderSnapshot {
  readonly days: readonly LadderDayCell[];
  readonly streak: number;
  readonly personalBest: number;
  readonly totalAttempts: number;
}

/** Formats a Date as local `YYYY-MM-DD`. */
export function toLocalDateKey(date: Date = new Date()): string {
  const y = String(date.getFullYear());
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDays(base: Date, delta: number): string {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
  return toLocalDateKey(copy);
}

/** Reads saved ladder entries from `localStorage` safely. */
export function loadLadderEntries(): readonly LadderEntry[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(STAGE_LADDER_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LadderEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as LadderEntry).date === 'string' &&
        typeof (item as LadderEntry).score === 'number',
    );
  } catch {
    return [];
  }
}

/** Appends a new attempt to `localStorage` (keeping the latest 120 entries). */
export function recordLadderAttempt(
  entry: Omit<LadderEntry, 'date'> & { readonly date?: string },
): readonly LadderEntry[] {
  const next: LadderEntry = {
    date: entry.date ?? toLocalDateKey(),
    score: Math.max(0, Math.min(100, Math.round(entry.score))),
    wpm: Math.max(0, Math.round(entry.wpm)),
    lang: entry.lang,
    ...(entry.fillers !== undefined ? { fillers: Math.max(0, Math.round(entry.fillers)) } : {}),
  };
  const merged = [...loadLadderEntries(), next].slice(-120);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STAGE_LADDER_STORAGE_KEY, JSON.stringify(merged));
    }
  } catch {
    // Ignore private-browsing storage quota errors.
  }
  return merged;
}

/** Computes the 30-day grid, current consecutive-day streak, and personal best score. */
export function buildStageLadder(
  entries: readonly LadderEntry[],
  today: Date = new Date(),
): StageLadderSnapshot {
  const bestByDay = new Map<string, number>();
  let personalBest = 0;
  for (const e of entries) {
    personalBest = Math.max(personalBest, e.score);
    const prev = bestByDay.get(e.date) ?? -1;
    if (e.score > prev) bestByDay.set(e.date, e.score);
  }

  const days: LadderDayCell[] = [];
  for (let offset = -29; offset <= 0; offset += 1) {
    const key = shiftDays(today, offset);
    const bestScore = bestByDay.get(key) ?? 0;
    days.push({ date: key, active: bestByDay.has(key), bestScore });
  }

  let streak = 0;
  let cursor = 0;
  if (!bestByDay.has(shiftDays(today, 0)) && bestByDay.has(shiftDays(today, -1))) {
    cursor = -1;
  }
  while (bestByDay.has(shiftDays(today, cursor))) {
    streak += 1;
    cursor -= 1;
  }

  return { days, streak, personalBest, totalAttempts: entries.length };
}
