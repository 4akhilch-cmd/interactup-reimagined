/**
 * @module components/HeroLightMomentum
 * Pure-CSS 3D-shaded floating shapes behind the hero content with subtle
 * rAF-throttled pointer parallax (±8 px on desktop only) and zero motion
 * under `prefers-reduced-motion`.
 */
import { useEffect, useRef, type ReactElement } from 'react';
import { isReducedMotion } from './motionPrefs';
import './hero-light-momentum.css';

const PARALLAX_MAX_PX = 8;

function bindPointerParallax(el: HTMLElement): () => void {
  let rafId = 0;
  let targetX = 0;
  let targetY = 0;
  const apply = (): void => {
    rafId = 0;
    el.style.setProperty('--hlm-px', `${targetX.toFixed(1)}px`);
    el.style.setProperty('--hlm-py', `${targetY.toFixed(1)}px`);
  };
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') return;
    const nx = event.clientX / Math.max(window.innerWidth, 1) - 0.5;
    const ny = event.clientY / Math.max(window.innerHeight, 1) - 0.5;
    targetX = Math.max(-PARALLAX_MAX_PX, Math.min(PARALLAX_MAX_PX, nx * PARALLAX_MAX_PX * 2));
    targetY = Math.max(-PARALLAX_MAX_PX, Math.min(PARALLAX_MAX_PX, ny * PARALLAX_MAX_PX * 2));
    if (!rafId) rafId = window.requestAnimationFrame(apply);
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onMove);
  };
}

/**
 * Renders 5 pure-CSS 3D-looking shapes (3 visible on phone) behind `#stage`.
 * @returns An `aria-hidden` decorative layer with `contain: strict`.
 */
export function HeroLightMomentum(): ReactElement {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el || isReducedMotion()) return undefined;
    const isDesktop =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(min-width: 768px) and (pointer: fine)').matches;
    return isDesktop ? bindPointerParallax(el) : undefined;
  }, []);

  return (
    <div ref={layerRef} className="hlm-layer" aria-hidden="true">
      <div className="hlm-parallax">
        <span className="hlm-shape hlm-sphere" />
        <span className="hlm-shape hlm-torus" />
        <span className="hlm-shape hlm-cube" />
        <span className="hlm-shape hlm-pill hlm-desktop-only" />
        <span className="hlm-shape hlm-blob hlm-desktop-only" />
      </div>
    </div>
  );
}
