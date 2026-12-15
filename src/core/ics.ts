/**
 * @module core/ics
 * RFC 5545 iCalendar generator and Google Calendar link builder for dated
 * InteractUp competitions and events. Only emits events/links when real
 * `start` and `end` ISO dates exist — never invents dates.
 */
import type { Competition } from '../content/programs';

/** A competition or event entry that may include verified ISO start and end timestamps. */
export interface DatedCompetition extends Competition {
  readonly start?: string;
  readonly end?: string;
}

/** Stable URL-safe slug for a competition or event name. */
export function slugifyEventId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Formats an ISO timestamp as `YYYYMMDDTHHMMSSZ` for iCalendar & Google Calendar. */
function toIcsUtc(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

/** Returns `true` only when `item` has valid `start` and `end` ISO timestamps (`end >= start`). */
export function hasValidDates(item: { readonly start?: string; readonly end?: string }): boolean {
  if (!item.start || !item.end) return false;
  const startMs = Date.parse(item.start);
  const endMs = Date.parse(item.end);
  return !Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs >= startMs;
}

function resolveUtcRange(item: {
  readonly start?: string;
  readonly end?: string;
}): { readonly dtStart: string; readonly dtEnd: string } | null {
  if (!hasValidDates(item) || !item.start || !item.end) return null;
  const dtStart = toIcsUtc(item.start);
  const dtEnd = toIcsUtc(item.end);
  if (!dtStart || !dtEnd) return null;
  return { dtStart, dtEnd };
}

/**
 * Builds a `calendar.google.com/calendar/render` URL for a dated competition/event,
 * or `null` if real `start` and `end` dates are missing or invalid.
 */
export function buildGoogleCalendarUrl(item: DatedCompetition): string | null {
  const range = resolveUtcRange(item);
  if (!range) return null;
  const details = item.href ? `${item.summary}\n\n${item.href}` : item.summary;
  const qs = new URLSearchParams({
    action: 'TEMPLATE',
    text: item.name,
    dates: `${range.dtStart}/${range.dtEnd}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${qs.toString()}`;
}

/**
 * Builds the `/api/events.ics?id=<slug>` download URL for a dated item,
 * or `null` when the item has no valid `start`/`end` dates.
 */
export function buildEventIcsUrl(item: DatedCompetition): string | null {
  if (!hasValidDates(item)) return null;
  return `/api/events.ics?id=${encodeURIComponent(slugifyEventId(item.name))}`;
}

/** Escapes special characters per RFC 5545 TEXT rules. */
function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/** Builds a single `VEVENT` block if `item` has valid `start` and `end` dates, else `null`. */
export function buildCompetitionVEvent(item: DatedCompetition, stampUtc: string): string | null {
  const range = resolveUtcRange(item);
  if (!range) return null;
  const slug = slugifyEventId(item.name);
  return [
    'BEGIN:VEVENT',
    `UID:${slug}@interactup.in`,
    `DTSTAMP:${stampUtc}`,
    `DTSTART:${range.dtStart}`,
    `DTEND:${range.dtEnd}`,
    `SUMMARY:${escapeIcsText(item.name)}`,
    `DESCRIPTION:${escapeIcsText(item.summary)}`,
    `URL:${item.href}`,
    'END:VEVENT',
  ].join('\r\n');
}

/**
 * Generates an RFC 5545 iCalendar feed for all dated competitions (or a single
 * event matching `filterId`). Undated competitions are always skipped.
 */
export function buildCalendarFeed(
  competitions: readonly DatedCompetition[],
  now: Date = new Date(),
  filterId?: string,
): string {
  const stamp = toIcsUtc(now.toISOString()) ?? '20261215T000000Z';
  const list = filterId
    ? competitions.filter((item) => slugifyEventId(item.name) === filterId)
    : competitions;
  const events = list
    .map((item) => buildCompetitionVEvent(item, stamp))
    .filter((block): block is string => block !== null);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//InteractUp//Competitions//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:InteractUp Competitions',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
