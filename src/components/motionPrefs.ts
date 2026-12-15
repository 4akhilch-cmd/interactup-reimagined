/**
 * @module components/motionPrefs
 * Shared reduced-motion check for animations across components.
 */

/**
 * Returns true when the user prefers reduced motion.
 * @returns Whether `(prefers-reduced-motion: reduce)` matches.
 */
export function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
