/**
 * @module effects/HeroPhotoExpand
 * Effect 2: Expands the centre InteractUp stage photo from card proportions to
 * a full-bleed 16:9 band image as the user scrolls past the hero, using CSS
 * `animation-timeline: view()` with an IntersectionObserver + scroll fallback
 * (transform & clip-path only — zero CLS). The ink stats band slides over it.
 */
import { useEffect, useRef, type ReactElement } from 'react';
import { clamp, cssSupports, prefersReducedMotion } from './motion-utils';
import './hero-photo-expand.css';

const PROGRESS_VAR = '--hpe-progress';

function computeBandProgress(el: HTMLElement): number {
  const rect = el.getBoundingClientRect();
  const vh = Math.max(window.innerHeight, 1);
  const start = vh;
  const end = vh * 0.25;
  return clamp((start - rect.top) / Math.max(start - end, 1), 0, 1);
}

function bindScrollExpand(band: HTMLElement): () => void {
  let visible = typeof IntersectionObserver !== 'function';
  let rafId = 0;
  const update = (): void => {
    rafId = 0;
    band.style.setProperty(PROGRESS_VAR, computeBandProgress(band).toFixed(3));
  };
  const onScroll = (): void => {
    if (visible && !rafId) rafId = window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  const observer =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((entries) => {
          visible = Boolean(entries[0]?.isIntersecting);
          if (visible) update();
        })
      : null;
  observer?.observe(band);

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
    observer?.disconnect();
    band.style.removeProperty(PROGRESS_VAR);
  };
}

/**
 * Renders the expanding 16:9 stage photo band immediately before the ink stats
 * band. Fully static at final 16:9 size under `prefers-reduced-motion`.
 */
export function HeroPhotoExpand(): ReactElement {
  const bandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const band = bandRef.current;
    if (!band || prefersReducedMotion() || cssSupports('animation-timeline', 'view()', false)) {
      return;
    }
    return bindScrollExpand(band);
  }, []);

  return (
    <div
      ref={bandRef}
      className="hpe-band"
      data-testid="hero-photo-expand"
      aria-label="InteractUp live campus stage"
    >
      <div className="hpe-stage">
        <figure className="hpe-media">
          <img
            className="hpe-img"
            src="/moments/moment-02-640.webp"
            alt="InteractUp speaker leading an interactive campus circle session with a clip-on mic"
            width={640}
            height={361}
            loading="lazy"
            decoding="async"
          />
          <figcaption className="hpe-caption">Live on campus · 45+ chapters</figcaption>
        </figure>
      </div>
    </div>
  );
}
