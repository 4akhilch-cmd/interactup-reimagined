/**
 * @module effects/HeroTextFill
 * Effect 1: Renders the `#stage-heading` hero headline ("Start to be great.")
 * as 1.5 px ink outline text that fills left-to-right with solid ink (and
 * crimson for "great.") over the first 40% of viewport scroll or toward the
 * pointer on hover. Phone starts >= 60% filled at first paint; real text stays
 * selectable and screen-reader accessible; static filled under reduced motion.
 */
import { useEffect, type ReactElement } from 'react';
import { useUiLang } from '../components/useUiLang';
import { clamp, cssSupports, prefersReducedMotion } from './motion-utils';
import './hero-text-fill.css';

const READY_CLASS = 'htf-ready';
const FILL_VAR = '--htf-fill';
const LAYER_ATTR = 'data-htf-layer';

function getBaseFillPercent(): number {
  if (typeof window === 'undefined') return 100;
  return window.innerWidth < 768 ? 65 : 20;
}

function computeScrollFill(): number {
  const baseFill = getBaseFillPercent();
  const threshold = Math.max(window.innerHeight * 0.4, 1);
  const progress = clamp(window.scrollY / threshold, 0, 1);
  return Math.round(baseFill + (100 - baseFill) * progress);
}

function mountFillLayer(heading: HTMLElement, lead: string, accent: string): HTMLSpanElement {
  const existing = heading.querySelector<HTMLSpanElement>(`[${LAYER_ATTR}]`);
  const layer = existing ?? document.createElement('span');
  layer.className = 'htf-fill-layer';
  layer.setAttribute(LAYER_ATTR, 'true');
  layer.setAttribute('aria-hidden', 'true');
  layer.textContent = `${lead} `;
  const em = document.createElement('em');
  em.className = 'htf-accent';
  em.textContent = accent;
  layer.appendChild(em);
  if (!existing) heading.appendChild(layer);
  return layer;
}

function computePointerPct(heading: HTMLElement, clientX: number): number | null {
  const rect = heading.getBoundingClientRect();
  if (rect.width <= 0) return null;
  return Math.max(
    computeScrollFill(),
    Math.round(clamp((clientX - rect.left) / rect.width, 0, 1) * 100),
  );
}

function bindPointerFill(
  heading: HTMLElement,
  setPct: (pct: number) => void,
  onLeave: () => void,
): () => void {
  let pointerRaf = 0;
  let pendingX: number | null = null;
  const apply = (clientX: number): void => {
    const pct = computePointerPct(heading, clientX);
    if (pct !== null) setPct(pct);
  };
  const onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (pointerRaf) {
      pendingX = e.clientX;
      return;
    }
    apply(e.clientX);
    pointerRaf = window.requestAnimationFrame(() => {
      pointerRaf = 0;
      if (pendingX !== null) {
        const nextX = pendingX;
        pendingX = null;
        apply(nextX);
      }
    });
  };
  heading.addEventListener('pointermove', onPointerMove, { passive: true });
  heading.addEventListener('pointerleave', onLeave);
  return () => {
    window.cancelAnimationFrame(pointerRaf);
    heading.removeEventListener('pointermove', onPointerMove);
    heading.removeEventListener('pointerleave', onLeave);
  };
}

function bindHeadlineFill(heading: HTMLElement): () => void {
  let rafId = 0;
  let lastPct = -1;
  const setPct = (pct: number): void => {
    if (pct === lastPct) return;
    lastPct = pct;
    heading.style.setProperty(FILL_VAR, `${String(pct)}%`);
  };
  const applyScrollFill = (): void => {
    rafId = 0;
    setPct(computeScrollFill());
  };
  const onScroll = (): void => {
    if (!rafId) rafId = window.requestAnimationFrame(applyScrollFill);
  };
  applyScrollFill();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  const unbindPointer = bindPointerFill(heading, setPct, applyScrollFill);
  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    unbindPointer();
  };
}

/**
 * Enhances `#stage-heading` with scroll + pointer left-to-right ink fill.
 * Mounts as a zero-layout-impact enhancer inside {@link HeroStage}.
 */
export function HeroTextFill(): ReactElement | null {
  const { t } = useUiLang();

  useEffect(() => {
    const heading = document.getElementById('stage-heading');
    if (
      !heading ||
      prefersReducedMotion() ||
      !cssSupports('-webkit-text-stroke', '1.5px black', true)
    ) {
      return;
    }
    const layer = mountFillLayer(heading, t.heroTitleLead, t.heroTitleAccent);
    heading.classList.add(READY_CLASS);
    const unbind = bindHeadlineFill(heading);
    return () => {
      unbind();
      heading.classList.remove(READY_CLASS);
      heading.style.removeProperty(FILL_VAR);
      layer.remove();
    };
  }, [t.heroTitleLead, t.heroTitleAccent]);

  return null;
}
