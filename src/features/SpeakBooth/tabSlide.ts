/**
 * @module features/SpeakBooth/tabSlide
 * Directional 16 px crossfade helper for Speak Booth tab switching.
 * Pure CSS transitions (no keyframes), disabled under prefers-reduced-motion.
 */
import { useEffect, useRef, type RefObject } from 'react';
import { isReducedMotion } from '../../components/motionPrefs';
import type { BoothMode } from './ModeTabs';

/** Ordered Speak Booth tabs used to determine slide travel direction. */
export const BOOTH_MODE_ORDER: readonly BoothMode[] = ['solo', 'debate', 'interview'];

/** Slide travel direction: `'left'` when moving to a right tab, `'right'` when moving left. */
export type SlideDirection = 'left' | 'right' | 'none';

/**
 * Computes the panel slide travel direction between two Speak Booth tabs.
 * @param prev - Previously active tab.
 * @param next - Newly selected tab.
 * @returns `'left'`, `'right'`, or `'none'` if unchanged.
 */
export function getTabSlideDirection(prev: BoothMode, next: BoothMode): SlideDirection {
  const prevIdx = BOOTH_MODE_ORDER.indexOf(prev);
  const nextIdx = BOOTH_MODE_ORDER.indexOf(next);
  if (prevIdx === -1 || nextIdx === -1 || prevIdx === nextIdx) return 'none';
  return nextIdx > prevIdx ? 'left' : 'right';
}

/**
 * Applies a 16 px directional CSS transition on `panelRef` whenever `mode` changes.
 * @param mode - Current Speak Booth mode.
 * @returns Ref to attach to `#sb-tabpanel`.
 */
export function useTabSlide(mode: BoothMode): RefObject<HTMLDivElement | null> {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const prevModeRef = useRef<BoothMode>(mode);

  useEffect(() => {
    const prev = prevModeRef.current;
    prevModeRef.current = mode;
    const panel = panelRef.current;
    const dir = getTabSlideDirection(prev, mode);
    if (!panel || dir === 'none' || isReducedMotion()) return undefined;

    panel.dataset['slideDir'] = dir;
    panel.dataset['slideState'] = 'enter';
    panel.getBoundingClientRect();
    const rafId = requestAnimationFrame(() => {
      delete panel.dataset['slideState'];
    });
    return () => {
      cancelAnimationFrame(rafId);
      delete panel.dataset['slideState'];
    };
  }, [mode]);

  return panelRef;
}
