/**
 * @module components/useNavState
 * Scroll-progress hairline hook and IntersectionObserver scrollspy hook for {@link NavBar}.
 */
import { useEffect, useState, type RefObject } from 'react';

/**
 * Updates `--scroll-p` on the hairline progress bar as the visitor scrolls.
 * @param barRef Ref to the progress bar fill element.
 */
export function useScrollProgress(barRef: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const update = (): void => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      barRef.current?.style.setProperty('--scroll-p', ratio.toFixed(4));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [barRef]);
}

/**
 * Tracks the currently visible section ID for `aria-current="true"` nav scrollspy.
 * @param sectionIds Ordered list of DOM section IDs to observe.
 * @returns The active section ID or empty string.
 */
export function useActiveSection(sectionIds: readonly string[]): string {
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) setActiveId(visible.target.id);
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 },
    );
    elements.forEach((el) => {
      obs.observe(el);
    });
    return () => {
      obs.disconnect();
    };
  }, [sectionIds]);

  return activeId;
}
