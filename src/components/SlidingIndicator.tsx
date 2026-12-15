/**
 * @module components/SlidingIndicator
 * Shared 2 px violet active-tab indicator that slides and resizes via GPU-only
 * `transform: translateX(...) scaleX(...)` (200 ms ease-out, off under reduced motion).
 */
import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import './sliding-indicator.css';

/** Geometry result for positioning the 1 px-wide indicator bar via transform. */
export interface IndicatorMetrics {
  readonly x: number;
  readonly width: number;
  readonly visible: boolean;
}

/** Pure helper computing horizontal offset and width relative to the scroll container. */
export function computeIndicatorMetrics(
  container: { readonly left: number; readonly scrollLeft: number },
  target: { readonly left: number; readonly width: number } | null,
): IndicatorMetrics {
  if (!target || target.width <= 0) return { x: 0, width: 0, visible: false };
  return {
    x: Math.round(target.left - container.left + container.scrollLeft),
    width: Math.round(target.width),
    visible: true,
  };
}

/** Props for {@link SlidingIndicator}. */
export interface SlidingIndicatorProps {
  readonly containerRef: RefObject<HTMLElement | null>;
  readonly activeSelector: string;
  readonly dep: string;
  readonly inverse?: boolean;
}

/**
 * Renders a 2 px sliding indicator bar anchored to the bottom of `containerRef`.
 * @param props Container ref, active item CSS selector, and dependency key.
 * @returns The decorative indicator element.
 */
export function SlidingIndicator({
  containerRef,
  activeSelector,
  dep,
  inverse = false,
}: SlidingIndicatorProps): ReactElement {
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const sync = (): void => {
      const container = containerRef.current;
      const bar = barRef.current;
      if (!container || !bar) return;
      const active = container.querySelector<HTMLElement>(activeSelector);
      const cRect = container.getBoundingClientRect();
      const tRect = active ? active.getBoundingClientRect() : null;
      const m = computeIndicatorMetrics(
        { left: cRect.left, scrollLeft: container.scrollLeft },
        tRect ? { left: tRect.left, width: tRect.width } : null,
      );
      bar.style.setProperty('--ind-x', `${String(m.x)}px`);
      bar.style.setProperty('--ind-w', String(m.width));
      bar.style.setProperty('--ind-o', m.visible ? '1' : '0');
    };
    sync();
    window.addEventListener('resize', sync, { passive: true });
    return () => {
      window.removeEventListener('resize', sync);
    };
  }, [containerRef, activeSelector, dep]);

  return (
    <span
      ref={barRef}
      aria-hidden="true"
      className={inverse ? 'sliding-indicator sliding-indicator-inverse' : 'sliding-indicator'}
    />
  );
}
