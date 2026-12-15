/**
 * @module components/Reveal
 * Lightweight CSS + IntersectionObserver scroll reveal: 12 px upward rise +
 * opacity fade, once. Instant under `prefers-reduced-motion` or without IO.
 */
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { isReducedMotion } from './motionPrefs';

/** Props for {@link Reveal}. */
export interface RevealProps {
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * Animates children into view with a short 12 px rise once on scroll.
 * @param props Content and optional className.
 * @returns The reveal container.
 */
export function Reveal({ children, className }: RevealProps): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(
    () => isReducedMotion() || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    obs.observe(node);
    return () => {
      obs.disconnect();
    };
  }, [visible]);

  const stateClass = visible ? 'reveal reveal-visible' : 'reveal';
  return (
    <div ref={ref} className={className ? `${stateClass} ${className}` : stateClass}>
      {children}
    </div>
  );
}
