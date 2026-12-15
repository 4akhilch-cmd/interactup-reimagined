/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEventsIcsHandler } from '../../api/events.ics';
import { CompetitionsStrip } from '../../src/components/CompetitionsStrip';
import {
  buildCalendarFeed,
  buildEventIcsUrl,
  buildGoogleCalendarUrl,
  hasValidDates,
  slugifyEventId,
  type DatedCompetition,
} from '../../src/core/ics';

const DATED_ITEM: DatedCompetition = {
  name: 'National Debate Cup 2026',
  tag: 'Debate',
  summary: 'Open parliamentary debate across India.',
  href: 'https://unstop.com/debate-cup',
  start: '2026-12-22T10:00:00Z',
  end: '2026-12-22T12:00:00Z',
};

const UNDATED_ITEM: DatedCompetition = {
  name: 'Open Showcase',
  tag: 'Speaking',
  summary: 'Ongoing campus speaking showcase.',
  href: 'https://unstop.com/open-showcase',
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('core/ics calendar links & /api/events.ics?id=', () => {
  it('builds Google Calendar and .ics URLs only for items with valid start and end dates', () => {
    expect(hasValidDates(DATED_ITEM)).toBe(true);
    expect(hasValidDates(UNDATED_ITEM)).toBe(false);
    expect(hasValidDates({ start: '2026-12-22T12:00:00Z', end: '2026-12-22T10:00:00Z' })).toBe(
      false,
    );

    const gcal = buildGoogleCalendarUrl(DATED_ITEM);
    expect(gcal).toContain('https://calendar.google.com/calendar/render?');
    expect(gcal).toContain('action=TEMPLATE');
    expect(gcal).toContain('20261222T100000Z%2F20261222T120000Z');
    expect(buildGoogleCalendarUrl(UNDATED_ITEM)).toBeNull();

    const icsUrl = buildEventIcsUrl(DATED_ITEM);
    expect(icsUrl).toBe(`/api/events.ics?id=${slugifyEventId(DATED_ITEM.name)}`);
    expect(buildEventIcsUrl(UNDATED_ITEM)).toBeNull();
  });

  it('filters /api/events.ics feed by ?id= query parameter', async () => {
    const second: DatedCompetition = {
      ...DATED_ITEM,
      name: 'Founder Pitch Finale',
    };
    const allFeed = buildCalendarFeed([DATED_ITEM, second, UNDATED_ITEM]);
    expect(allFeed).toContain('SUMMARY:National Debate Cup 2026');
    expect(allFeed).toContain('SUMMARY:Founder Pitch Finale');
    expect(allFeed).not.toContain('Open Showcase');

    let body = '';
    await createEventsIcsHandler({ competitions: [DATED_ITEM, second] })(
      {
        method: 'GET',
        url: '/api/events.ics?id=founder-pitch-finale',
        headers: {},
      },
      {
        statusCode: 0,
        setHeader: () => undefined,
        end: (chunk?: string | Uint8Array) => {
          body = typeof chunk === 'string' ? chunk : '';
        },
      },
    );
    expect(body).toContain('SUMMARY:Founder Pitch Finale');
    expect(body).not.toContain('SUMMARY:National Debate Cup 2026');
  });
});

describe('CompetitionsStrip & BulletinStrip calendar buttons', () => {
  it('renders no calendar buttons for undated bundled competitions', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: false }), { status: 500 }),
    );
    render(<CompetitionsStrip />);
    expect(screen.queryByRole('link', { name: 'Add to Google Calendar' })).toBeNull();
    expect(screen.queryByRole('link', { name: '.ics' })).toBeNull();
  });

  it('renders Add to Google Calendar and .ics buttons for dated Sheet competitions and events', async () => {
    const payload = JSON.stringify({
      ok: true,
      source: 'sheet',
      competitions: [DATED_ITEM, UNDATED_ITEM],
      announcements: [],
      events: [
        {
          id: 'ev-1',
          title: 'Delhi Chapter Open Mic',
          date: '2026-12-26T11:00:00Z',
          end: '2026-12-26T13:00:00Z',
          city: 'Delhi NCR',
          href: 'https://interactup.in',
        },
        {
          id: 'ev-2',
          title: 'TBA Campus Meetup',
          date: 'Coming soon',
        },
      ],
      dropped: { competitions: 0, announcements: 0, events: 0 },
    });
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(payload, { status: 200, headers: { 'Content-Type': 'application/json' } }),
      ),
    );

    render(<CompetitionsStrip />);

    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: 'Add to Google Calendar' })).toHaveLength(2);
    });
    const gcalLinks = screen.getAllByRole('link', { name: 'Add to Google Calendar' });
    const icsLinks = screen.getAllByRole('link', { name: '.ics' });
    expect(icsLinks).toHaveLength(2);
    expect(gcalLinks[0]?.getAttribute('href')).toContain('calendar.google.com/calendar/render');
    expect(icsLinks.map((el) => el.getAttribute('href'))).toContain(
      '/api/events.ics?id=national-debate-cup-2026',
    );
    expect(icsLinks.map((el) => el.getAttribute('href'))).toContain(
      '/api/events.ics?id=delhi-chapter-open-mic',
    );
  });
});
