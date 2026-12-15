/**
 * @module components/IndiaLineMap
 * Editorial ink-line SVG of the official Survey of India boundary from
 * `src/scene/indiaBoundary.ts`. Draws itself in once (`stroke-dashoffset`, 1.6 s)
 * then stamps in the 4 vermilion hub dots with mono labels and a paper halo.
 * In interactive mode (hero), each hub dot is a 44 px keyboard-accessible button
 * opening {@link CityMapCard}. Reused in `IndiaHubMap` in compact mode.
 */
import { useCallback, useRef, useState, type ReactElement } from 'react';
import { CITIES } from '../content/impact';
import {
  buildHubBeacons,
  buildIndiaSvgPath,
  MAP_SVG,
  projectCitiesSvg,
  projectLatLonSvg,
  type LatLon,
  type SvgCityPoint,
} from '../scene/indiaOutline';
import { CityMapCard } from './CityMapCard';
import { isReducedMotion } from './motionPrefs';

const OFFICIAL_PATH = buildIndiaSvgPath();
const HUB_POINTS = projectCitiesSvg(buildHubBeacons(CITIES));

const TIER_HUB_COORDS: readonly LatLon[] = [
  [26.9, 75.8],
  [23.0, 72.6],
  [26.8, 80.9],
  [17.4, 78.5],
  [21.1, 79.1],
  [30.7, 76.8],
  [25.6, 85.1],
  [11.0, 77.0],
];

/** Props for {@link IndiaLineMap}. */
export interface IndiaLineMapProps {
  readonly compact?: boolean;
  readonly showTierHubs?: boolean;
  readonly interactive?: boolean;
}

function HubMarks(): ReactElement {
  return (
    <>
      {HUB_POINTS.map((hub, idx) => (
        <g key={hub.name} className={`india-hub india-hub-${String(idx)}`}>
          <circle className="india-hub-dot" cx={hub.x} cy={hub.y} r={hub.combined ? 5.2 : 4.2} />
          <text
            className="india-hub-label"
            x={hub.x + hub.labelDx}
            y={hub.y + hub.labelDy}
            textAnchor={hub.anchor}
          >
            {hub.name}
          </text>
        </g>
      ))}
    </>
  );
}

interface HubButtonsProps {
  readonly activeHub: SvgCityPoint | null;
  readonly setBtnRef: (idx: number, el: HTMLButtonElement | null) => void;
  readonly onOpen: (hub: SvgCityPoint, idx: number) => void;
}

function InteractiveHubButtons({ activeHub, setBtnRef, onOpen }: HubButtonsProps): ReactElement {
  return (
    <div className="india-hub-buttons">
      {HUB_POINTS.map((hub, idx) => {
        const xPct = `${((hub.x / MAP_SVG.width) * 100).toFixed(2)}%`;
        const yPct = `${((hub.y / MAP_SVG.height) * 100).toFixed(2)}%`;
        const selected = activeHub?.name === hub.name;
        return (
          <button
            key={hub.name}
            ref={(el) => {
              setBtnRef(idx, el);
              if (el) {
                el.style.setProperty('--hx', xPct);
                el.style.setProperty('--hy', yPct);
              }
            }}
            type="button"
            className={selected ? 'india-hub-btn india-hub-btn-active' : 'india-hub-btn'}
            aria-label={`${hub.name}: see what's on`}
            aria-expanded={selected}
            onClick={() => {
              onOpen(hub, idx);
            }}
          >
            <span className="sr-only">{hub.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function TierHubDots(): ReactElement {
  return (
    <>
      {TIER_HUB_COORDS.map(([lat, lon]) => {
        const [x, y] = projectLatLonSvg(lat, lon);
        return (
          <circle
            key={`${String(lat)}-${String(lon)}`}
            className="india-tier-dot"
            cx={x}
            cy={y}
            r={2.6}
          />
        );
      })}
    </>
  );
}

function MapSvg({
  compact,
  showTierHubs,
}: {
  readonly compact: boolean;
  readonly showTierHubs: boolean;
}): ReactElement {
  const reduced = isReducedMotion();
  const svgClasses = [
    'india-line-map',
    compact ? 'india-line-map-compact' : '',
    !reduced && !compact ? 'india-line-map-draw' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <svg
      className={svgClasses}
      viewBox={`0 0 ${String(MAP_SVG.width)} ${String(MAP_SVG.height)}`}
      role="img"
      aria-label="Official map of India highlighting Delhi NCR, Mumbai · Pune, Bengaluru and Kolkata"
    >
      <path className="india-boundary-path" d={OFFICIAL_PATH} pathLength={1} />
      {showTierHubs ? <TierHubDots /> : null}
      <HubMarks />
    </svg>
  );
}

function MapExtras({
  interactive,
  interacted,
  activeHub,
  onClose,
}: {
  readonly interactive: boolean;
  readonly interacted: boolean;
  readonly activeHub: SvgCityPoint | null;
  readonly onClose: () => void;
}): ReactElement | null {
  if (!interactive) return null;
  return (
    <>
      {interacted ? null : <p className="map-tap-hint">Tap a city</p>}
      {activeHub ? <CityMapCard hub={activeHub} onClose={onClose} /> : null}
    </>
  );
}

/**
 * Renders the official Survey of India ink-line map with interactive hub buttons.
 * @param props Optional compact sizing, Tier-2/3 hubs, and interactive hub mode.
 * @returns The map wrapper element.
 */
export function IndiaLineMap({
  compact = false,
  showTierHubs = false,
  interactive = false,
}: IndiaLineMapProps = {}): ReactElement {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [interacted, setInteracted] = useState(false);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeHub = activeIdx === null ? null : (HUB_POINTS[activeIdx] ?? null);

  const handleOpen = (hub: SvgCityPoint, idx: number): void => {
    setInteracted(true);
    setActiveIdx(activeHub?.name === hub.name ? null : idx);
  };

  const handleClose = useCallback((): void => {
    const returnIdx = activeIdx;
    setActiveIdx(null);
    if (returnIdx !== null) btnRefs.current[returnIdx]?.focus();
  }, [activeIdx]);

  const setBtnRef = (idx: number, el: HTMLButtonElement | null): void => {
    btnRefs.current[idx] = el;
  };

  return (
    <div className={compact ? 'india-map-wrap india-map-wrap-compact' : 'india-map-wrap'}>
      <div className="india-map-stage">
        <MapSvg compact={compact} showTierHubs={showTierHubs} />
        {interactive ? (
          <InteractiveHubButtons activeHub={activeHub} setBtnRef={setBtnRef} onOpen={handleOpen} />
        ) : null}
      </div>
      <MapExtras
        interactive={interactive}
        interacted={interacted}
        activeHub={activeHub}
        onClose={handleClose}
      />
    </div>
  );
}
