/**
 * @module components/CompaniesShowcase
 * Renders `#partners`: compact row of the 4 core ways to partner, link to `/partners.html`
 * for full details, and a collapsed disclosure drawer for the Project Brief Builder & map.
 */
import { type ReactElement } from 'react';
import { ProjectBriefBuilder } from '../features';
import { DisclosureDrawer } from './DisclosureDrawer';
import { IndiaHubMap } from './IndiaHubMap';
import { isReducedMotion } from './motionPrefs';
import { PARTNER_WAYS } from './PartnerModels';
import { Reveal } from './Reveal';

const CORE_PARTNER_WAYS = PARTNER_WAYS.slice(0, 4);

function openBriefForTrack(trackId: string): void {
  window.dispatchEvent(new CustomEvent('iu:open-disclosure', { detail: 'brief' }));
  window.dispatchEvent(new CustomEvent('iu:select-track', { detail: trackId }));
  requestAnimationFrame(() => {
    const target = document.getElementById('brief');
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  });
}

function PartnerWaysCompactRow(): ReactElement {
  return (
    <div className="partner-ways-compact" role="region" aria-label="Ways to partner">
      {CORE_PARTNER_WAYS.map((way, idx) => (
        <article key={way.id} className="paper-card partner-way-compact-card">
          <span className="card-index">{String(idx + 1).padStart(2, '0')}</span>
          <h3 className="partner-way-title">{way.title}</h3>
          <p className="partner-way-brief">{way.whatYouGet}</p>
          <button
            type="button"
            className="link-underlined partner-way-btn"
            onClick={() => {
              openBriefForTrack(way.trackId);
            }}
          >
            Scope this track →
          </button>
        </article>
      ))}
    </div>
  );
}

function PartnerActions(): ReactElement {
  return (
    <div className="companies-scope-row">
      <button
        type="button"
        className="btn btn-ink"
        onClick={() => {
          openBriefForTrack('mystery');
        }}
      >
        Scope a project
      </button>
      <a className="btn btn-outline" href="/partners" target="_blank" rel="noopener noreferrer">
        Full partner details →
      </a>
    </div>
  );
}

/**
 * Renders the compact `#partners` showcase: 4 ways to partner, link to full partner
 * details, and a collapsed disclosure containing the Project Brief Builder and hub map.
 * @returns The partners showcase layout.
 */
export function CompaniesShowcase(): ReactElement {
  return (
    <div className="companies-stack">
      <Reveal>
        <PartnerWaysCompactRow />
        <PartnerActions />
      </Reveal>
      <DisclosureDrawer
        id="brief"
        aliasIds={['brief-builder-anchor']}
        kicker="Project Brief Builder · 5 Metros + 45+ Chapters"
        title="Scope a Pan-India Project"
        teaser="Pick your track, cities and timeline to generate a structured WhatsApp brief."
        openLabel="Open brief builder →"
      >
        <div className="companies-lower">
          <IndiaHubMap />
          <div className="brief-slot">
            <ProjectBriefBuilder />
          </div>
        </div>
      </DisclosureDrawer>
    </div>
  );
}
