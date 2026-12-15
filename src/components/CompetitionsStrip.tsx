/**
 * @module components/CompetitionsStrip
 * Horizontal snap-scrolling showcase of live Unstop competitions from `COMPETITIONS`
 * in crisp Paper cards (<= 70% viewport height on phone).
 */
import type { ReactElement } from 'react';
import { COMPETITIONS, type Competition } from '../content/programs';
import { BulletinStrip } from '../features';
import { Reveal } from './Reveal';

const EXTERNAL_TARGET = '_blank';
const EXTERNAL_REL = 'noopener noreferrer';

function CompetitionCard({
  item,
  index,
}: {
  readonly item: Competition;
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
    </article>
  );
}

/**
 * Renders `#competitions` cards in a horizontal snap-scroll track.
 * @returns The competitions strip element.
 */
export function CompetitionsStrip(): ReactElement {
  return (
    <Reveal>
      <BulletinStrip />
      <div className="comp-track" role="region" aria-label="Open Unstop competitions" tabIndex={0}>
        {COMPETITIONS.map((item, idx) => (
          <CompetitionCard key={item.name} item={item} index={idx} />
        ))}
      </div>
    </Reveal>
  );
}
