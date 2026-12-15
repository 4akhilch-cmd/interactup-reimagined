/**
 * @module components/CompaniesShowcase
 * Renders `#partners`: reach poster band, 6 real-content partnership models,
 * 3-step workflow, selectable `PROJECT_TRACKS` strip with `"Scope a project ↓"`
 * and `"Download partner one-pager"` CTAs, `IndiaHubMap`, and `<ProjectBriefBuilder />`.
 */
import { useState, type ReactElement } from 'react';
import { PROJECT_TRACKS, type ProjectTrack } from '../content/impact';
import { ProjectBriefBuilder } from '../features';
import { IndiaHubMap } from './IndiaHubMap';
import { isReducedMotion } from './motionPrefs';
import { PartnerProcess, PartnerReachBand, PartnerWaysGrid } from './PartnerModels';
import { Reveal } from './Reveal';

function TrackCard({
  track,
  index,
  selected,
  onSelect,
}: {
  readonly track: ProjectTrack;
  readonly index: number;
  readonly selected: boolean;
  readonly onSelect: () => void;
}): ReactElement {
  const isPast = track.status === 'Past live project';
  return (
    <button
      type="button"
      className={selected ? 'paper-card bento-card bento-card-selected' : 'paper-card bento-card'}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <div className="bento-top">
        <span className="card-index">{String(index + 1).padStart(2, '0')}</span>
        <span className={isPast ? 'track-badge track-badge-past' : 'track-badge'}>
          {track.status}
        </span>
      </div>
      <h4 className="bento-title">{track.name}</h4>
      <p className="bento-summary">{track.summary}</p>
    </button>
  );
}

function dispatchAndScroll(trackId: string): void {
  window.dispatchEvent(new CustomEvent('iu:select-track', { detail: trackId }));
  const target = document.getElementById('brief-builder-anchor');
  if (target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }
}

interface ProjectTracksStripProps {
  readonly selectedId: string;
  readonly onSelect: (id: string) => void;
  readonly onScope: () => void;
}

function ProjectTracksStrip({
  selectedId,
  onSelect,
  onScope,
}: ProjectTracksStripProps): ReactElement {
  return (
    <>
      <h3 className="partner-subhead">Live project tracks</h3>
      <div className="bento-grid" role="region" aria-label="Live project tracks">
        {PROJECT_TRACKS.map((track, idx) => (
          <TrackCard
            key={track.id}
            track={track}
            index={idx}
            selected={track.id === selectedId}
            onSelect={() => {
              onSelect(track.id);
            }}
          />
        ))}
      </div>
      <div className="companies-scope-row">
        <button type="button" className="btn btn-ink" onClick={onScope}>
          Scope a project ↓
        </button>
        <a
          className="btn btn-secondary"
          href="/partners.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          Download partner one-pager
        </a>
      </div>
    </>
  );
}

/**
 * Renders the `#partners` showcase, reach poster band, partnership models, workflow,
 * project tracks, printable one-pager CTA, India map, and brief builder.
 * @returns The partners showcase layout.
 */
export function CompaniesShowcase(): ReactElement {
  const [selectedId, setSelectedId] = useState<string>(PROJECT_TRACKS[0]?.id ?? 'mystery');

  const handleSelectAndScope = (trackId: string): void => {
    setSelectedId(trackId);
    dispatchAndScroll(trackId);
  };

  return (
    <div className="companies-stack">
      <Reveal>
        <PartnerReachBand />
      </Reveal>
      <Reveal>
        <PartnerWaysGrid onSelectTrack={handleSelectAndScope} />
      </Reveal>
      <Reveal>
        <PartnerProcess />
      </Reveal>
      <Reveal>
        <ProjectTracksStrip
          selectedId={selectedId}
          onSelect={setSelectedId}
          onScope={() => {
            dispatchAndScroll(selectedId);
          }}
        />
      </Reveal>
      <Reveal className="companies-lower">
        <IndiaHubMap />
        <div id="brief-builder-anchor" className="brief-slot">
          <ProjectBriefBuilder />
        </div>
      </Reveal>
    </div>
  );
}
