/**
 * @module features/ProgramExplorer
 * Interactive explorer for all 13 InteractUp programmes with track chips
 * and an "Only for me" toggle synced with the active audience lens.
 */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useRef, useState, type ReactElement } from 'react';
import { SlidingIndicator } from '../../components/SlidingIndicator';
import { PROGRAMS, type Audience } from '../../content/programs';
import {
  AUDIENCE_LABELS,
  filterPrograms,
  TRACK_OPTIONS,
  type TrackFilter,
} from '../../core/filter-programs';
import { useAudience } from '../../hooks/useAudience';
import { ProgramCard } from './ProgramCard';
import './program-explorer.css';

interface ExplorerToolbarProps {
  readonly track: TrackFilter;
  readonly audience: Audience | null;
  readonly onlyForMe: boolean;
  readonly onSelectTrack: (track: TrackFilter) => void;
  readonly onToggleMine: () => void;
}

function TrackChips({
  track,
  onSelectTrack,
}: {
  readonly track: TrackFilter;
  readonly onSelectTrack: (track: TrackFilter) => void;
}): ReactElement {
  const chipsRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={chipsRef}
      className="pe-chips sliding-indicator-host"
      role="group"
      aria-label="Filter programmes by track"
    >
      {TRACK_OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          className="pe-chip"
          data-track={option.id}
          aria-pressed={track === option.id}
          onClick={() => {
            onSelectTrack(option.id);
          }}
        >
          {option.label}
        </button>
      ))}
      <SlidingIndicator
        containerRef={chipsRef}
        activeSelector="[aria-pressed='true']"
        dep={track}
      />
    </div>
  );
}

/** Renders the track filter chips and the audience-bound "Only for me" toggle. */
function ExplorerToolbar({
  track,
  audience,
  onlyForMe,
  onSelectTrack,
  onToggleMine,
}: ExplorerToolbarProps): ReactElement {
  const mineLabel = audience ? `Only for me (${AUDIENCE_LABELS[audience]})` : 'Only for me';
  return (
    <div className="pe-toolbar">
      <TrackChips track={track} onSelectTrack={onSelectTrack} />
      <button
        type="button"
        className="pe-chip pe-chip-amber"
        aria-pressed={onlyForMe && audience !== null}
        disabled={audience === null}
        onClick={onToggleMine}
      >
        {mineLabel}
      </button>
    </div>
  );
}

/** Renders the animated programme grid or an empty-state reset prompt. */
function ProgramGrid({
  visible,
  animateLayout,
  onReset,
}: {
  readonly visible: readonly (typeof PROGRAMS)[number][];
  readonly animateLayout: boolean;
  readonly onReset: () => void;
}): ReactElement {
  if (visible.length === 0) {
    return (
      <div className="pe-empty">
        <p>No programmes match this track and audience combination.</p>
        <button type="button" className="pe-chip" onClick={onReset}>
          Show all programmes
        </button>
      </div>
    );
  }
  return (
    <motion.div layout={animateLayout} className="pe-grid">
      <AnimatePresence mode="popLayout" initial={false}>
        {visible.map((program) => (
          <ProgramCard key={program.id} program={program} animateLayout={animateLayout} />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}

/**
 * Renders the filterable Programme Explorer with zero required props.
 * @returns The Programme Explorer section widget.
 */
export function ProgramExplorer(): ReactElement {
  const { audience } = useAudience();
  const reducedMotion = useReducedMotion();
  const [track, setTrack] = useState<TrackFilter>('all');
  const [onlyForMe, setOnlyForMe] = useState(false);

  const visible = useMemo(
    () => filterPrograms(PROGRAMS, { track, audience, onlyForMe }),
    [track, audience, onlyForMe],
  );

  return (
    <div className="pe-shell">
      <ExplorerToolbar
        track={track}
        audience={audience}
        onlyForMe={onlyForMe}
        onSelectTrack={setTrack}
        onToggleMine={() => {
          setOnlyForMe((prev) => !prev);
        }}
      />
      <div className="pe-meta" role="status" aria-live="polite">
        <span>
          Showing {visible.length} of {PROGRAMS.length} programmes
        </span>
        {audience === null && (
          <span>Choose your audience above to enable &ldquo;Only for me&rdquo;.</span>
        )}
      </div>
      <ProgramGrid
        visible={visible}
        animateLayout={!reducedMotion}
        onReset={() => {
          setTrack('all');
          setOnlyForMe(false);
        }}
      />
    </div>
  );
}
