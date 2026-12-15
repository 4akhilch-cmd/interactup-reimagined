/**
 * @module components/IndiaMapSvg
 * Pure SVG showpiece renderer for "India, lit up by its speakers":
 * official Survey of India outline (unmodified), violet->crimson->amber
 * halftone dot-matrix fill, static outer glow, animated hub-to-hub arcs,
 * and pulsing chapter hub beacons with bilingual labels.
 */
import { useId, type ReactElement } from 'react';
import {
  buildIndiaSvgPath,
  MAP_SVG,
  projectLatLonSvg,
  type LatLon,
  type SvgCityPoint,
} from '../scene/indiaOutline';
import { getHubDisplayName, type HubArc } from './india-map-arcs';
import { isReducedMotion } from './motionPrefs';

const OFFICIAL_PATH = buildIndiaSvgPath();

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

/** Props for {@link IndiaMapSvg}. */
export interface IndiaMapSvgProps {
  readonly hubs: readonly SvgCityPoint[];
  readonly arcs: readonly HubArc[];
  readonly hotIdx: number | null;
  readonly lang: 'en' | 'hi';
  readonly compact: boolean;
  readonly showTierHubs: boolean;
}

function buildMapAriaLabel(hubs: readonly SvgCityPoint[], lang: 'en' | 'hi'): string {
  const hubNames = hubs.map((h) => getHubDisplayName(h.name, lang)).join(', ');
  if (lang === 'hi') {
    return `भारत का आधिकारिक मानचित्र, इंटरैक्टअप के वक्ता हब: ${hubNames}`;
  }
  return `Official map of India lit up by InteractUp speaker hubs: ${hubNames}`;
}

function SvgDefs({ idPrefix }: { readonly idPrefix: string }): ReactElement {
  return (
    <defs>
      <linearGradient id={`${idPrefix}-grad`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7C3AED" />
        <stop offset="52%" stopColor="#E11D48" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <clipPath id={`${idPrefix}-clip`}>
        <path d={OFFICIAL_PATH} />
      </clipPath>
      <pattern id={`${idPrefix}-dots`} width="7" height="7" patternUnits="userSpaceOnUse">
        <circle cx="3.5" cy="3.5" r="1.7" fill="#ffffff" />
      </pattern>
      <mask id={`${idPrefix}-mask`}>
        <rect width={MAP_SVG.width} height={MAP_SVG.height} fill={`url(#${idPrefix}-dots)`} />
      </mask>
      <filter id={`${idPrefix}-glow`} x="-12%" y="-12%" width="124%" height="124%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
    </defs>
  );
}

function ArcsLayer({
  arcs,
  hotIdx,
  gradRef,
}: {
  readonly arcs: readonly HubArc[];
  readonly hotIdx: number | null;
  readonly gradRef: string;
}): ReactElement {
  return (
    <g className="india-arcs-layer" aria-hidden="true">
      {arcs.map((arc) => {
        const active = hotIdx !== null && (arc.fromIdx === hotIdx || arc.toIdx === hotIdx);
        return (
          <g key={arc.id}>
            <path
              className={active ? 'india-arc-base india-arc-active' : 'india-arc-base'}
              d={arc.d}
            />
            <path
              className={active ? 'india-arc-packet india-arc-active' : 'india-arc-packet'}
              d={arc.d}
              pathLength={1}
              stroke={active ? '#F59E0B' : gradRef}
              style={{ animationDelay: `${String(arc.delaySec)}s` }}
            />
          </g>
        );
      })}
    </g>
  );
}

function HubsLayer({
  hubs,
  hotIdx,
  lang,
}: {
  readonly hubs: readonly SvgCityPoint[];
  readonly hotIdx: number | null;
  readonly lang: 'en' | 'hi';
}): ReactElement {
  return (
    <g>
      {hubs.map((hub, idx) => {
        const isHot = hotIdx === idx;
        const r = hub.combined ? 5.2 : 4.2;
        const baseCls = `india-hub india-hub-${String(idx)} india-hub-group`;
        return (
          <g key={hub.name} className={isHot ? `${baseCls} india-hub-hot` : baseCls}>
            <circle className="india-hub-ring india-hub-ring-1" cx={hub.x} cy={hub.y} r={r} />
            <circle className="india-hub-ring india-hub-ring-2" cx={hub.x} cy={hub.y} r={r} />
            <circle className="india-hub-dot" cx={hub.x} cy={hub.y} r={r} />
            <text
              className="india-hub-label"
              x={hub.x + hub.labelDx}
              y={hub.y + hub.labelDy}
              textAnchor={hub.anchor}
            >
              {getHubDisplayName(hub.name, lang)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function TierHubDots(): ReactElement {
  return (
    <g aria-hidden="true">
      {TIER_HUB_COORDS.map(([lat, lon]) => {
        const [x, y] = projectLatLonSvg(lat, lon);
        return (
          <circle
            key={`${String(lat)}-${String(lon)}`}
            className="india-tier-dot"
            cx={x}
            cy={y}
            r={2.5}
          />
        );
      })}
    </g>
  );
}

function buildSvgClass(compact: boolean): string {
  return [
    'india-line-map',
    compact ? 'india-line-map-compact' : '',
    !isReducedMotion() && !compact ? 'india-line-map-draw' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Renders the illuminated dot-matrix official India SVG map with network arcs
 * and pulsing speaker hub beacons.
 */
export function IndiaMapSvg({
  hubs,
  arcs,
  hotIdx,
  lang,
  compact,
  showTierHubs,
}: IndiaMapSvgProps): ReactElement {
  const uid = useId().replace(/:/g, '');
  const gradRef = `url(#${uid}-grad)`;
  return (
    <svg
      className={buildSvgClass(compact)}
      viewBox={`0 0 ${String(MAP_SVG.width)} ${String(MAP_SVG.height)}`}
      role="img"
      aria-label={buildMapAriaLabel(hubs, lang)}
    >
      <SvgDefs idPrefix={uid} />
      <path className="india-land-base" d={OFFICIAL_PATH} />
      <g clipPath={`url(#${uid}-clip)`}>
        <rect
          className="india-dot-fill"
          width={MAP_SVG.width}
          height={MAP_SVG.height}
          fill={gradRef}
          mask={`url(#${uid}-mask)`}
        />
      </g>
      <path
        className="india-boundary-glow"
        d={OFFICIAL_PATH}
        stroke={gradRef}
        filter={`url(#${uid}-glow)`}
      />
      <path className="india-boundary-path" d={OFFICIAL_PATH} pathLength={1} stroke={gradRef} />
      <ArcsLayer arcs={arcs} hotIdx={hotIdx} gradRef={gradRef} />
      {showTierHubs ? <TierHubDots /> : null}
      <HubsLayer hubs={hubs} hotIdx={hotIdx} lang={lang} />
    </svg>
  );
}
