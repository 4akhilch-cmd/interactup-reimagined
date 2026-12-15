/**
 * @module api/events.ics
 * GET `/api/events.ics` — RFC 5545 iCalendar feed of dated InteractUp competitions.
 * Never invents dates for undated competitions.
 */
import { COMPETITIONS } from '../src/content/programs';
import { buildCalendarFeed, type DatedCompetition } from '../src/core/ics';
import { createTextGetHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

/** Injectable dependencies for testing `/api/events.ics`. */
export interface EventsIcsDeps {
  readonly competitions?: readonly DatedCompetition[];
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly now?: () => Date;
}

/** Creates the `GET /api/events.ics` HTTP handler. */
export function createEventsIcsHandler(deps: EventsIcsDeps = {}): ApiHandler {
  return createTextGetHandler({
    contentType: 'text/calendar; charset=utf-8',
    headers: {
      'Content-Disposition': 'attachment; filename="interactup-events.ics"',
      'Cache-Control': 'public, max-age=3600',
    },
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: () =>
      buildCalendarFeed(deps.competitions ?? COMPETITIONS, (deps.now ?? (() => new Date()))()),
  });
}

export default createEventsIcsHandler();
