/**
 * @module core/content-sheet
 * Zod schemas and bundled fallback for Google-Sheet-driven site content
 * (`GET /api/content`: `competitions`, `announcements`, `events`).
 */
import { z } from 'zod';
import { COMPETITIONS, type Competition } from '../content/programs';
import { parseCsv } from './csv';

const HttpsUrl = z.url().refine((u) => u.startsWith('https://'), 'Must be an https:// URL');

/** Strict schema for a `competitions` sheet row. */
export const CompetitionRowSchema = z.object({
  name: z.string().trim().min(2).max(160),
  tag: z.string().trim().min(2).max(40),
  summary: z.string().trim().min(5).max(400),
  href: HttpsUrl,
  start: z.string().trim().max(40).optional(),
  end: z.string().trim().max(40).optional(),
});

/** Strict schema for an `announcements` ("From the bulletin") sheet row. */
export const AnnouncementRowSchema = z.object({
  id: z.string().trim().min(1).max(60),
  title: z.string().trim().min(2).max(140),
  detail: z.string().trim().min(4).max(320),
  href: HttpsUrl.optional(),
  date: z.string().trim().max(40).optional(),
});

/** Strict schema for an `events` sheet row. */
export const EventRowSchema = z.object({
  id: z.string().trim().min(1).max(60),
  title: z.string().trim().min(2).max(140),
  date: z.string().trim().min(4).max(40),
  end: z.string().trim().max(40).optional(),
  city: z.string().trim().max(80).optional(),
  href: HttpsUrl.optional(),
});

/** Validated competition entry (compatible with bundled {@link Competition}). */
export type LiveCompetition = z.infer<typeof CompetitionRowSchema>;
/** Validated bulletin announcement entry. */
export type LiveAnnouncement = z.infer<typeof AnnouncementRowSchema>;
/** Validated community event entry. */
export type LiveEvent = z.infer<typeof EventRowSchema>;

/** Response payload returned by `GET /api/content`. */
export interface ContentApiResponse {
  readonly ok: true;
  readonly source: 'sheet' | 'bundled';
  readonly competitions: readonly (Competition | LiveCompetition)[];
  readonly announcements: readonly LiveAnnouncement[];
  readonly events: readonly LiveEvent[];
  readonly dropped: {
    readonly competitions: number;
    readonly announcements: number;
    readonly events: number;
  };
}

/** Validates parsed CSV rows against `schema`, dropping invalid rows and returning the count. */
export function validateSheetTab<T>(
  csvText: string,
  schema: z.ZodType<T>,
): { readonly items: readonly T[]; readonly dropped: number } {
  const rows = parseCsv(csvText);
  const items: T[] = [];
  let dropped = 0;
  for (const row of rows) {
    const cleaned = Object.fromEntries(Object.entries(row).filter(([, val]) => val.length > 0));
    const checked = schema.safeParse(cleaned);
    if (checked.success) items.push(checked.data);
    else dropped += 1;
  }
  return { items, dropped };
}

/** Builds the deterministic bundled fallback response when no Sheet env var is configured. */
export function getBundledContent(): ContentApiResponse {
  return {
    ok: true,
    source: 'bundled',
    competitions: COMPETITIONS,
    announcements: [],
    events: [],
    dropped: { competitions: 0, announcements: 0, events: 0 },
  };
}
