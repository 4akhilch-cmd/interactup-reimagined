/**
 * @module components/CountUpValue
 * Counts a stat numeral up once over 900 ms (ease-out cubic) when 50% visible.
 * Screen readers and reduced-motion / no-JS always see the real final number.
 */
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { isReducedMotion } from './motionPrefs';

const DURATION_MS = 900;

/**
 * Cubic ease-out curve clamped to [0, 1].
 * @param progress - Normalized time in [0, 1].
 * @returns Eased progress in [0, 1].
 */
export function easeOutCubic(progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return 1 - (1 - clamped) ** 3;
}

/**
 * Formats a stat value using Indian grouping plus its suffix.
 * @param value - Integer value to format.
 * @param suffix - Trailing suffix such as `+` or empty string.
 * @returns Formatted numeral string.
 */
export function formatStatValue(value: number, suffix: string): string {
  return `${Math.round(value).toLocaleString('en-IN')}${suffix}`;
}

function startCountAnimation(target: number, onFrame: (next: number | null) => void): () => void {
  const start = performance.now();
  let rafId = 0;
  onFrame(0);
  const tick = (now: number): void => {
    const progress = (now - start) / DURATION_MS;
    if (progress >= 1) {
      onFrame(null);
      return;
    }
    onFrame(Math.round(target * easeOutCubic(progress)));
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
  return () => {
    if (rafId !== 0) cancelAnimationFrame(rafId);
  };
}

function useCountOnce(hostRef: RefObject<HTMLSpanElement | null>, value: number): number | null {
  const hasRunRef = useRef(false);
  const [display, setDisplay] = useState<number | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (
      !el ||
      hasRunRef.current ||
      isReducedMotion() ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return undefined;
    }
    let cancelRaf: (() => void) | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!hasRunRef.current && entries.some((entry) => entry.isIntersecting)) {
          hasRunRef.current = true;
          observer.disconnect();
          cancelRaf = startCountAnimation(value, setDisplay);
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelRaf?.();
    };
  }, [hostRef, value]);

  return display;
}

interface CountUpValueProps {
  readonly value: number;
  readonly suffix: string;
  readonly className?: string;
}

/**
 * Renders a stat numeral that animates from 0 to `value` once when 50% in view.
 * @param props - Target value, suffix, and optional className.
 * @returns Accessible stat numeral span.
 */
export function CountUpValue({ value, suffix, className }: CountUpValueProps): ReactElement {
  const hostRef = useRef<HTMLSpanElement>(null);
  const display = useCountOnce(hostRef, value);
  const finalText = formatStatValue(value, suffix);

  return (
    <span ref={hostRef} className={className} data-counting={display !== null ? 'true' : undefined}>
      {display === null ? (
        finalText
      ) : (
        <>
          <span className="sr-only">{finalText}</span>
          <span aria-hidden="true">{formatStatValue(display, suffix)}</span>
        </>
      )}
    </span>
  );
}
