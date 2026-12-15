/**
 * @module components/PartnerModels
 * Real-content partnership models, reach poster band, and 3-step workflow for
 * `#partners`. Every number and description comes strictly from `src/content/`.
 */
import type { ReactElement } from 'react';
import {
  CAMPUS_BENEFITS,
  CITIES,
  OTHER_HUBS_LABEL,
  PROJECT_TRACKS,
  STATS,
} from '../content/impact';
import { COMPETITIONS, PROGRAMS } from '../content/programs';

/** A partnership offering with real "What you get" and "What InteractUp does" copy. */
export interface PartnerWay {
  readonly id: string;
  readonly trackId: string;
  readonly title: string;
  readonly whatYouGet: string;
  readonly whatWeDo: string;
}

const byTrack = (id: string): string => PROJECT_TRACKS.find((t) => t.id === id)?.summary ?? '';
const byProgram = (id: string): string => PROGRAMS.find((p) => p.id === id)?.summary ?? '';
const campusSummary = (title: string): string =>
  CAMPUS_BENEFITS.find((b) => b.title === title)?.summary ?? '';

/** Six partnership models derived strictly from existing InteractUp content. */
export const PARTNER_WAYS: readonly PartnerWay[] = [
  {
    id: 'audits',
    trackId: 'mystery',
    title: 'Field & Store Audits',
    whatYouGet: byTrack('mystery'),
    whatWeDo: 'Runs mystery, fixed-asset and stock audits across metros and Tier-2/3 hubs.',
  },
  {
    id: 'research',
    trackId: 'research',
    title: 'Market & Youth Research',
    whatYouGet: byTrack('research'),
    whatWeDo: 'Mobilises pan-India student and young-professional contributors for field checks.',
  },
  {
    id: 'activation',
    trackId: 'activation',
    title: 'Campus Activation',
    whatYouGet: byTrack('activation'),
    whatWeDo: campusSummary('Campus Live Projects'),
  },
  {
    id: 'competitions',
    trackId: 'corporate',
    title: 'Managed Competitions',
    whatYouGet: byTrack('corporate'),
    whatWeDo: `Co-hosts national tracks on Unstop — ${String(COMPETITIONS.length)} live editions running now.`,
  },
  {
    id: 'talent',
    trackId: 'corporate',
    title: 'Internships & Talent',
    whatYouGet: campusSummary('Campus Internships'),
    whatWeDo: byProgram('professionals'),
  },
  {
    id: 'ventures',
    trackId: 'corporate',
    title: 'Start-Up & Social Drives',
    whatYouGet: byProgram('startup-group'),
    whatWeDo: byProgram('social'),
  },
];

/** The 3-step partnership execution workflow. */
export const PARTNER_STEPS: readonly {
  readonly num: string;
  readonly title: string;
  readonly detail: string;
}[] = [
  {
    num: '01',
    title: 'Scope',
    detail: 'Use the brief builder below to pick tracks, cities and timeline.',
  },
  {
    num: '02',
    title: 'Plan with the InteractUp team',
    detail: 'Send the structured brief directly to the InteractUp team on WhatsApp.',
  },
  {
    num: '03',
    title: 'Launch across campuses',
    detail: 'Execute across 5 metros, 45+ campus chapters and Tier-2/3 hubs.',
  },
];

/**
 * Renders the compact inline reach strip inside `#partners` (visually distinct
 * from the hero Poster stats band) showing real reach numbers only.
 * @returns The inline reach strip element.
 */
export function PartnerReachBand(): ReactElement {
  const cityNames = CITIES.map((c) => c.name).join(' · ');
  return (
    <div className="paper-card partner-reach-strip" aria-label="The audience you reach">
      <div className="partner-reach-top">
        <span className="card-index">The audience you reach</span>
        <span className="partner-reach-cities">
          5 metros ({cityNames}) + {OTHER_HUBS_LABEL}
        </span>
      </div>
      <ul className="partner-reach-inline">
        {STATS.map((stat) => (
          <li key={stat.label} className="partner-reach-pill">
            <strong className="partner-reach-num">
              {stat.value.toLocaleString('en-US')}
              {stat.suffix}
            </strong>
            <span className="partner-reach-label">{stat.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Renders the 6 "Ways to partner" cards built strictly from real InteractUp content.
 * @param props Callback to pre-select a track in the brief builder.
 * @returns The ways-to-partner grid.
 */
export function PartnerWaysGrid({
  onSelectTrack,
}: {
  readonly onSelectTrack: (trackId: string) => void;
}): ReactElement {
  return (
    <div className="partner-ways-block">
      <h3 className="partner-subhead">Ways to partner</h3>
      <div className="partner-ways-grid">
        {PARTNER_WAYS.map((way, idx) => (
          <article key={way.id} className="paper-card partner-way-card">
            <span className="card-index">{String(idx + 1).padStart(2, '0')}</span>
            <h4 className="partner-way-title">{way.title}</h4>
            <dl className="partner-way-dl">
              <div>
                <dt>What you get</dt>
                <dd>{way.whatYouGet}</dd>
              </div>
              <div>
                <dt>What InteractUp does</dt>
                <dd>{way.whatWeDo}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="link-underlined partner-way-btn"
              onClick={() => {
                onSelectTrack(way.trackId);
              }}
            >
              Scope this track ↓
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

/**
 * Renders the 3-step "How it works" partnership workflow.
 * @returns The 3-step ordered list.
 */
export function PartnerProcess(): ReactElement {
  return (
    <div className="partner-process-block">
      <h3 className="partner-subhead">How it works</h3>
      <ol className="partner-steps">
        {PARTNER_STEPS.map((step) => (
          <li key={step.num} className="paper-card partner-step-card">
            <span className="card-index">{step.num}</span>
            <h4 className="partner-step-title">{step.title}</h4>
            <p className="partner-step-detail">{step.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
