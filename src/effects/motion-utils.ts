/**
 * @module effects/motion-utils
 * Shared zero-dependency helpers for `QUEUE-AGB21` signature effects.
 */

/** Clamps `value` into `[min, max]`. */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Returns true when the visitor has requested reduced motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Safe wrapper around `CSS.supports` for SSR and jsdom environments. */
export function cssSupports(property: string, value: string, fallback: boolean): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return fallback;
  return CSS.supports(property, value);
}
