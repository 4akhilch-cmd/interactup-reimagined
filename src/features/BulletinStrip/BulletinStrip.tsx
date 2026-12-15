/**
 * @module features/BulletinStrip
 * Renders the "From the bulletin" strip (announcements + dated Sheet events)
 * powered by `useContent()`. Hides completely when both lists are empty.
 */
import type { ReactElement } from 'react';
import type { LiveEvent } from '../../core/content-sheet';
import { buildEventIcsUrl, buildGoogleCalendarUrl, type DatedCompetition } from '../../core/ics';
import { useContent } from '../../hooks/useContent';
import './bulletin-strip.css';

function eventToDatedItem(ev: LiveEvent): DatedCompetition {
  return {
    name: ev.title,
    tag: ev.city ?? 'Event',
    summary: ev.city ? `${ev.title} — ${ev.city}` : ev.title,
    href: ev.href ?? 'https://interactup.in',
    start: ev.date,
    ...(ev.end ? { end: ev.end } : {}),
  };
}

function EventCalendarLinks({ event }: { readonly event: LiveEvent }): ReactElement | null {
  const dated = eventToDatedItem(event);
  const gcalUrl = buildGoogleCalendarUrl(dated);
  const icsUrl = buildEventIcsUrl(dated);
  if (!gcalUrl || !icsUrl) return null;
  return (
    <span className="comp-cal-actions">
      <a className="comp-cal-btn" href={gcalUrl} target="_blank" rel="noopener noreferrer">
        Add to Google Calendar
      </a>
      <a className="comp-cal-btn" href={icsUrl} download>
        .ics
      </a>
    </span>
  );
}

/**
 * Displays live InteractUp announcements and dated events from the published Google Sheet.
 * Returns `null` when both lists are empty so zero placeholder rows appear.
 */
export function BulletinStrip(): ReactElement | null {
  const { announcements, events } = useContent();
  if (announcements.length === 0 && events.length === 0) return null;

  return (
    <aside className="bs-strip" aria-label="From the bulletin">
      <div className="bs-head">
        <span className="bs-kicker">From the bulletin</span>
      </div>
      <ul className="bs-list">
        {announcements.map((item) => (
          <li key={item.id} className="bs-item">
            <div className="bs-copy">
              <strong className="bs-title">{item.title}</strong>
              <span className="bs-detail">{item.detail}</span>
            </div>
            {item.href && (
              <a className="bs-link" href={item.href} target="_blank" rel="noopener noreferrer">
                Open →
              </a>
            )}
          </li>
        ))}
        {events.map((ev) => (
          <li key={ev.id} className="bs-item">
            <div className="bs-copy">
              <strong className="bs-title">{ev.title}</strong>
              {ev.city && <span className="bs-detail">{ev.city}</span>}
            </div>
            <EventCalendarLinks event={ev} />
          </li>
        ))}
      </ul>
    </aside>
  );
}
