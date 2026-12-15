/**
 * @module effects/DraggableGallery
 * Effect 3: Enhances the `.osg-track` "On stage" poster strip with desktop
 * click-drag momentum, subtle ±4 deg tilt while dragging, snap to nearest card,
 * keyboard arrow-key navigation with visible focus, native phone swipe, and a
 * live "N / M" counter. Fully static under `prefers-reduced-motion`.
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import './draggable-gallery.css';

const DRAGGING_CLASS = 'dg-dragging';
const TILT_VAR = '--dg-tilt';

interface DragState {
  active: boolean;
  pointerId: number;
  startX: number;
  startScroll: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  rafId: number;
}

function createDragState(): DragState {
  return {
    active: false,
    pointerId: -1,
    startX: 0,
    startScroll: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    rafId: 0,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getCards(track: HTMLElement): HTMLElement[] {
  return Array.from(track.querySelectorAll<HTMLElement>('.osg-card'));
}

function findNearestIndex(track: HTMLElement, cards: readonly HTMLElement[]): number {
  if (cards.length === 0) return 0;
  const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
  if (maxScroll > 0 && track.scrollLeft >= maxScroll - 4) return cards.length - 1;
  const trackLeft = track.offsetLeft;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < cards.length; i += 1) {
    const card = cards[i];
    if (!card) continue;
    const dist = Math.abs(card.offsetLeft - trackLeft - track.scrollLeft);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function scrollToCard(track: HTMLElement, cards: readonly HTMLElement[], idx: number): number {
  if (cards.length === 0) return 0;
  const clamped = clamp(idx, 0, cards.length - 1);
  const target = cards[clamped];
  if (!target) return clamped;
  const left = Math.max(0, target.offsetLeft - track.offsetLeft);
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof track.scrollTo === 'function') {
    track.scrollTo({ left, behavior });
  } else {
    track.scrollLeft = left;
  }
  return clamped;
}

function runMomentumAndSnap(
  track: HTMLElement,
  state: DragState,
  onIndex: (index: number) => void,
): void {
  const snapNow = (): void => {
    const cards = getCards(track);
    const idx = findNearestIndex(track, cards);
    scrollToCard(track, cards, idx);
    onIndex(idx);
  };
  if (prefersReducedMotion() || Math.abs(state.velocity) < 0.15) {
    snapNow();
    return;
  }
  let v = clamp(state.velocity, -3.5, 3.5);
  const step = (): void => {
    track.scrollLeft -= v * 16;
    v *= 0.9;
    if (Math.abs(v) > 0.08) {
      state.rafId = window.requestAnimationFrame(step);
    } else {
      state.rafId = 0;
      snapNow();
    }
  };
  state.rafId = window.requestAnimationFrame(step);
}

function startDrag(track: HTMLElement, state: DragState, e: PointerEvent): void {
  if (e.pointerType === 'touch' || e.button !== 0) return;
  if (state.rafId) window.cancelAnimationFrame(state.rafId);
  state.active = true;
  state.pointerId = e.pointerId;
  state.startX = e.clientX;
  state.startScroll = track.scrollLeft;
  state.lastX = e.clientX;
  state.lastTime = performance.now();
  state.velocity = 0;
  track.classList.add(DRAGGING_CLASS);
  if (typeof track.setPointerCapture === 'function') track.setPointerCapture(e.pointerId);
}

function moveDrag(track: HTMLElement, state: DragState, e: PointerEvent): void {
  if (!state.active || e.pointerId !== state.pointerId) return;
  const now = performance.now();
  const dt = Math.max(now - state.lastTime, 8);
  state.velocity = (e.clientX - state.lastX) / dt;
  state.lastX = e.clientX;
  state.lastTime = now;
  track.scrollLeft = state.startScroll - (e.clientX - state.startX);
  const tilt = prefersReducedMotion() ? 0 : clamp(-state.velocity * 2.5, -4, 4);
  track.style.setProperty(TILT_VAR, `${tilt.toFixed(2)}deg`);
}

function endDrag(
  track: HTMLElement,
  state: DragState,
  e: PointerEvent,
  onIndex: (index: number) => void,
): void {
  if (!state.active || e.pointerId !== state.pointerId) return;
  state.active = false;
  track.classList.remove(DRAGGING_CLASS);
  track.style.removeProperty(TILT_VAR);
  if (typeof track.releasePointerCapture === 'function') {
    try {
      track.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released.
    }
  }
  runMomentumAndSnap(track, state, onIndex);
}

function bindPointerDrag(
  track: HTMLElement,
  state: DragState,
  onIndex: (index: number) => void,
): () => void {
  const onDown = (e: PointerEvent): void => {
    startDrag(track, state, e);
  };
  const onMove = (e: PointerEvent): void => {
    moveDrag(track, state, e);
  };
  const onUp = (e: PointerEvent): void => {
    endDrag(track, state, e, onIndex);
  };
  track.addEventListener('pointerdown', onDown);
  track.addEventListener('pointermove', onMove);
  track.addEventListener('pointerup', onUp);
  track.addEventListener('pointercancel', onUp);
  return () => {
    track.removeEventListener('pointerdown', onDown);
    track.removeEventListener('pointermove', onMove);
    track.removeEventListener('pointerup', onUp);
    track.removeEventListener('pointercancel', onUp);
  };
}

function bindKeyboardAndScroll(track: HTMLElement, onIndex: (index: number) => void): () => void {
  let activeIdx = 0;
  const setAndNotify = (idx: number): void => {
    activeIdx = idx;
    onIndex(idx);
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    const cards = getCards(track);
    if (cards.length === 0) return;
    const deltaMap: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
    let next: number | null = null;
    if (e.key in deltaMap) next = activeIdx + (deltaMap[e.key] ?? 0);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = cards.length - 1;
    if (next === null) return;
    e.preventDefault();
    setAndNotify(scrollToCard(track, cards, next));
  };

  const onScroll = (): void => {
    setAndNotify(findNearestIndex(track, getCards(track)));
  };

  track.addEventListener('keydown', onKeyDown);
  track.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    track.removeEventListener('keydown', onKeyDown);
    track.removeEventListener('scroll', onScroll);
  };
}

/** Props for {@link DraggableGallery}. */
export interface DraggableGalleryProps {
  readonly total?: number;
}

/**
 * Mounts inside `.osg-section` to add desktop click-drag momentum + tilt,
 * keyboard arrow-key stepping, and a live `N / M` card counter.
 */
export function DraggableGallery({ total = 8 }: DraggableGalleryProps): ReactElement {
  const barRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(1);
  const [count, setCount] = useState(total);

  useEffect(() => {
    const track = barRef.current?.closest('.osg-section')?.querySelector<HTMLElement>('.osg-track');
    if (!track) return;
    const cards = getCards(track);
    if (cards.length > 0) setCount(cards.length);
    track.classList.add('dg-enhanced');
    const state = createDragState();
    const onIndex = (idx: number): void => {
      setCurrent(idx + 1);
    };
    const unbindDrag = bindPointerDrag(track, state, onIndex);
    const unbindKeys = bindKeyboardAndScroll(track, onIndex);
    return () => {
      if (state.rafId) window.cancelAnimationFrame(state.rafId);
      track.classList.remove('dg-enhanced', DRAGGING_CLASS);
      track.style.removeProperty(TILT_VAR);
      unbindDrag();
      unbindKeys();
    };
  }, []);

  return (
    <div className="dg-bar" ref={barRef}>
      <span className="dg-counter" data-testid="osg-counter" aria-live="polite">
        {current} / {count}
      </span>
      <span className="dg-hint dg-hint-desktop">Drag or use ← → keys</span>
    </div>
  );
}
