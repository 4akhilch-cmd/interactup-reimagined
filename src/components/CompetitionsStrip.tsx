/**
 * @module components/CompetitionsStrip
 * Horizontal snap-scrolling showcase of live Unstop competitions from `useContent()`
 * (Sheet-driven with bundled `COMPETITIONS` fallback) in crisp Paper cards.
 * Dated items get "Add to Google Calendar" and ".ics" buttons; undated items get none.
 */
import type { ReactElement } from 'react';
import { buildEventIcsUrl, buildGoogleCalendarUrl, type DatedCompetition } from '../core/ics';
import { BulletinStrip } from '../features';
import { useContent } from '../hooks/useContent';
import { Reveal } from './Reveal';

const EXTERNAL_TARGET = '_blank';
const EXTERNAL_REL = 'noopener noreferrer';

function CalendarButtons({ item }: { readonly item: DatedCompetition }): ReactElement | null {
  const gcalUrl = buildGoogleCalendarUrl(item);
  const icsUrl = buildEventIcsUrl(item);
  if (!gcalUrl || !icsUrl) return null;
  return (
    <div className="comp-cal-actions">
      <a className="comp-cal-btn" href={gcalUrl} target={EXTERNAL_TARGET} rel={EXTERNAL_REL}>
        Add to Google Calendar
      </a>
      <a className="comp-cal-btn" href={icsUrl} download>
        .ics
      </a>
    </div>
  );
}

function CompetitionCard({
  item,
  index,
}: {
  readonly item: DatedCompetition;
  readonly index: number;
}): ReactElement {
  const num = String(index + 1).padStart(2, '0');
  return (
    <article className="paper-card comp-card">
      <div className="comp-meta">
        <span className="card-index">{num}</span>
        <span className="comp-tag">{item.tag}</span>
      </div>
      <h3 className="comp-title">{item.name}</h3>
      <p className="comp-summary">{item.summary}</p>
      <a
        className="link-underlined comp-cta"
        href={item.href}
        target={EXTERNAL_TARGET}
        rel={EXTERNAL_REL}
      >
        Register on Unstop →
      </a>
      <CalendarButtons item={item} />
    </article>
  );
}

/**
 * Renders `#competitions` cards in a horizontal snap-scroll track.
 * @returns The competitions strip element.
 */
export function CompetitionsStrip(): ReactElement {
  const { competitions } = useContent();
  return (
    <Reveal>
      <BulletinStrip />
      <div className="comp-track" role="region" aria-label="Open Unstop competitions" tabIndex={0}>
        {competitions.map((item, idx) => (
          <CompetitionCard key={item.name} item={item} index={idx} />
        ))}
      </div>
    </Reveal>
  );
}
