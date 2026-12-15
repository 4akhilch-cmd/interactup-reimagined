/**
 * @module core/ics
 * RFC 5545 iCalendar generator for InteractUp competitions. Only includes events
 * that carry real `start` and `end` ISO dates — never invents dates.
 */
import type { Competition } from '../content/programs';

/** A competition entry that includes verified ISO start and end timestamps. */
export interface DatedCompetition extends Competition {
  readonly start?: string;
  readonly end?: string;
}

/** Formats an ISO timestamp as `YYYYMMDDTHHMMSSZ` for iCalendar. */
function toIcsUtc(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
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
  if (!item.start || !item.end) return null;
  const dtStart = toIcsUtc(item.start);
  const dtEnd = toIcsUtc(item.end);
  if (!dtStart || !dtEnd) return null;
  const slug = item.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return [
    'BEGIN:VEVENT',
    `UID:${slug}@interactup.in`,
    `DTSTAMP:${stampUtc}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(item.name)}`,
    `DESCRIPTION:${escapeIcsText(item.summary)}`,
    `URL:${item.href}`,
    'END:VEVENT',
  ].join('\r\n');
}

/**
 * Generates an RFC 5545 iCalendar feed for all dated competitions.
 * Undated competitions are skipped rather than given invented dates.
 */
export function buildCalendarFeed(
  competitions: readonly DatedCompetition[],
  now: Date = new Date(),
): string {
  const stamp = toIcsUtc(now.toISOString()) ?? '20261215T000000Z';
  const events = competitions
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
