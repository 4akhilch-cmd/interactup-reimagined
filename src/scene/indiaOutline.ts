/**
 * @module scene/indiaOutline
 * SVG projection helpers over the official Survey of India boundary in
 * `src/scene/indiaBoundary.ts` (never simplified or cropped) plus merged city
 * beacons (`Mumbai · Pune`) for `IndiaLineMap`.
 */
import { CITIES, type City } from '../content/impact';
import { INDIA_OUTLINE, type LatLon } from './indiaBoundary';

export { INDIA_OUTLINE, type LatLon };

/** 2D SVG coordinate pair `[x, y]`. */
export type SvgPoint = readonly [number, number];

/** A featured hub beacon (Mumbai and Pune combined into one hub). */
export interface HubBeacon {
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  readonly combined: boolean;
}

/** Projected city label and position for the SVG line map. */
export interface SvgCityPoint {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly combined: boolean;
  readonly labelDx: number;
  readonly labelDy: number;
  readonly anchor: 'start' | 'end';
}

/** ViewBox dimensions for the official India line map SVG. */
export const MAP_SVG = {
  width: 340,
  height: 370,
  pad: 18,
} as const;

const BOUNDS = {
  minLat: 6.7,
  maxLat: 37.2,
  minLon: 68.0,
  maxLon: 97.6,
} as const;

const COS_REF = Math.cos((22 * Math.PI) / 180);

const LABEL_OFFSETS: Readonly<
  Record<string, { readonly dx: number; readonly dy: number; readonly anchor: 'start' | 'end' }>
> = {
  'Delhi NCR': { dx: 9, dy: 4, anchor: 'start' },
  'Mumbai · Pune': { dx: 9, dy: 4, anchor: 'start' },
  Bengaluru: { dx: 9, dy: 4, anchor: 'start' },
  Kolkata: { dx: -9, dy: -6, anchor: 'end' },
};

/**
 * Projects a geographic coordinate into the official India line map SVG viewBox
 * with aspect-ratio correction so no territory is distorted or cropped.
 * @param lat Latitude in degrees.
 * @param lon Longitude in degrees.
 * @returns `[x, y]` tuple in SVG units.
 */
export function projectLatLonSvg(lat: number, lon: number): SvgPoint {
  const lonSpan = (BOUNDS.maxLon - BOUNDS.minLon) * COS_REF;
  const latSpan = BOUNDS.maxLat - BOUNDS.minLat;
  const innerW = MAP_SVG.width - MAP_SVG.pad * 2;
  const innerH = MAP_SVG.height - MAP_SVG.pad * 2;
  const scale = Math.min(innerW / lonSpan, innerH / latSpan);
  const offsetX = (MAP_SVG.width - lonSpan * scale) / 2;
  const offsetY = (MAP_SVG.height - latSpan * scale) / 2;
  const x = offsetX + (lon - BOUNDS.minLon) * COS_REF * scale;
  const y = offsetY + (BOUNDS.maxLat - lat) * scale;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

/**
 * Builds the closed SVG path string for the complete, unmodified `INDIA_OUTLINE`.
 * @param polygon Boundary vertices (defaults to official `INDIA_OUTLINE`).
 * @returns SVG `d` path string.
 */
export function buildIndiaSvgPath(polygon: readonly LatLon[] = INDIA_OUTLINE): string {
  return `${polygon
    .map(([lat, lon], idx) => {
      const [x, y] = projectLatLonSvg(lat, lon);
      return `${idx === 0 ? 'M' : 'L'}${String(x)} ${String(y)}`;
    })
    .join(' ')} Z`;
}

/**
 * Derives the 4 featured hub beacons from `CITIES`, merging Mumbai and Pune
 * into one `"Mumbai · Pune"` hub.
 * @param cities Source cities from `src/content/impact.ts`.
 * @returns Merged hub beacons.
 */
export function buildHubBeacons(cities: readonly City[] = CITIES): readonly HubBeacon[] {
  const mumbai = cities.find((c) => c.name === 'Mumbai');
  const pune = cities.find((c) => c.name === 'Pune');
  const beacons: HubBeacon[] = [];

  for (const city of cities) {
    if (city.name === 'Pune' && mumbai) continue;
    if (city.name === 'Mumbai' && pune) {
      beacons.push({
        name: 'Mumbai · Pune',
        lat: (city.lat + pune.lat) / 2,
        lon: (city.lon + pune.lon) / 2,
        combined: true,
      });
      continue;
    }
    beacons.push({ name: city.name, lat: city.lat, lon: city.lon, combined: false });
  }
  return beacons;
}

/**
 * Projects the merged hub beacons into SVG coordinates with non-overlapping label offsets.
 * @param beacons Hub beacons (defaults to `buildHubBeacons(CITIES)`).
 * @returns Projected SVG city points.
 */
export function projectCitiesSvg(
  beacons: readonly HubBeacon[] = buildHubBeacons(CITIES),
): readonly SvgCityPoint[] {
  return beacons.map((b) => {
    const [x, y] = projectLatLonSvg(b.lat, b.lon);
    const pos = LABEL_OFFSETS[b.name] ?? { dx: 9, dy: 4, anchor: 'start' as const };
    return {
      name: b.name,
      x,
      y,
      combined: b.combined,
      labelDx: pos.dx,
      labelDy: pos.dy,
      anchor: pos.anchor,
    };
  });
}
