/**
 * @module components/india-map-arcs
 * Pure curved SVG network arcs between real InteractUp chapter hubs and
 * bilingual (EN / HI) hub labels for the "India, lit up by its speakers" map.
 */
import type { SvgCityPoint } from '../scene/indiaOutline';

/** A curved SVG arc connecting two hub indices. */
export interface HubArc {
  readonly id: string;
  readonly fromIdx: number;
  readonly toIdx: number;
  readonly d: string;
  readonly delaySec: number;
}

const HUB_LABELS_HI: Readonly<Record<string, string>> = {
  'Delhi NCR': 'दिल्ली NCR',
  'Mumbai · Pune': 'मुंबई · पुणे',
  Bengaluru: 'बेंगलुरु',
  Kolkata: 'कोलकाता',
};

const ARC_PAIRS: readonly (readonly [string, string, number])[] = [
  ['Delhi NCR', 'Mumbai · Pune', -22],
  ['Delhi NCR', 'Kolkata', -20],
  ['Mumbai · Pune', 'Bengaluru', -16],
  ['Bengaluru', 'Kolkata', 20],
  ['Delhi NCR', 'Bengaluru', 18],
];

/** Returns localized hub label for EN or HI UI language. */
export function getHubDisplayName(name: string, lang: 'en' | 'hi'): string {
  if (lang === 'hi') return HUB_LABELS_HI[name] ?? name;
  return name;
}

/** Returns honest chapter subline (no invented numbers). */
export function getHubSubline(combined: boolean, lang: 'en' | 'hi'): string {
  if (lang === 'hi') {
    return combined ? 'प्रमुख चैप्टर हब · 2 शहर' : 'चैप्टर हब · पूरे भारत में खुला';
  }
  return combined ? 'Chapter hub · Twin metro network' : 'Chapter hub · Open pan-India';
}

/** Builds quadratic Bezier SVG paths connecting the real chapter hubs. */
export function buildHubArcs(hubs: readonly SvgCityPoint[]): readonly HubArc[] {
  const indexByName = new Map(hubs.map((h, i) => [h.name, i] as const));
  const arcs: HubArc[] = [];

  for (let i = 0; i < ARC_PAIRS.length; i += 1) {
    const pair = ARC_PAIRS[i];
    if (!pair) continue;
    const [fromName, toName, bend] = pair;
    const fromIdx = indexByName.get(fromName);
    const toIdx = indexByName.get(toName);
    if (fromIdx === undefined || toIdx === undefined) continue;
    const a = hubs[fromIdx];
    const b = hubs[toIdx];
    if (!a || !b) continue;

    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const cx = Number((mx + (-dy / len) * bend).toFixed(1));
    const cy = Number((my + (dx / len) * bend).toFixed(1));
    arcs.push({
      id: `${String(fromIdx)}-${String(toIdx)}`,
      fromIdx,
      toIdx,
      d: `M${String(a.x)} ${String(a.y)} Q${String(cx)} ${String(cy)} ${String(b.x)} ${String(b.y)}`,
      delaySec: Number((i * 0.45).toFixed(2)),
    });
  }
  return arcs;
}
