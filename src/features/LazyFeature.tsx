/**
 * @module features/LazyFeature
 * Code-splits interactive feature chunks with `React.lazy`, mounting each chunk
 * ONLY when its container comes within 800 px of the viewport via
 * `IntersectionObserver` so below-the-fold JS never blocks first-screen TBT or CLS.
 */
import {
  lazy,
  startTransition,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
} from 'react';
import './lazy-feature.css';

type LazyLoader = () => Promise<{ default: ComponentType }>;

const warmLoaders: LazyLoader[] = [];
let warmScheduled = false;

/**
 * On the visitor's first scroll, touch or key press, fetches every feature chunk in
 * the background so a fast scroll never lands on a placeholder. Waiting for real
 * intent keeps the first load's main thread free (no extra blocking time).
 */
function scheduleWarmUp(): void {
  if (warmScheduled || typeof window === 'undefined') return;
  warmScheduled = true;
  const events = ['scroll', 'pointerdown', 'keydown'] as const;
  const run = (): void => {
    for (const name of events) window.removeEventListener(name, run);
    for (const load of warmLoaders) void load().catch(() => undefined);
  };
  for (const name of events) window.addEventListener(name, run, { once: true, passive: true });
}

/** Defers mounting until the element comes within 150 px of the viewport. */
function useNearViewport(ref: { current: HTMLDivElement | null }): boolean {
  const [ready, setReady] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (ready) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          startTransition(() => {
            setReady(true);
          });
        }
      },
      { rootMargin: '150px 0px' },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [ready, ref]);

  return ready;
}

/**
 * Wraps a dynamically imported feature component in a height-preserving Suspense boundary.
 * @param loader - Dynamic import returning `{ default: Component }`.
 * @param skeletonClass - CSS class reserving the feature's approximate height.
 * @param label - Accessible loading label.
 * @returns Zero-prop React component compatible with `App.tsx`.
 */
export function createLazyFeature(
  loader: LazyLoader,
  skeletonClass: string,
  label: string,
): () => ReactElement {
  const LazyComponent = lazy(loader);
  warmLoaders.push(loader);
  scheduleWarmUp();

  return function LazyFeatureBoundary(): ReactElement {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const shouldMount = useNearViewport(hostRef);
    const fallback = (
      <div className={`lf-skeleton ${skeletonClass}`} role="status" aria-label={label}>
        <span className="lf-line" aria-hidden="true" />
        <span className="lf-line lf-line-mid" aria-hidden="true" />
        <span className="lf-line lf-line-short" aria-hidden="true" />
      </div>
    );

    return (
      <div ref={hostRef}>
        {shouldMount ? (
          <Suspense fallback={fallback}>
            <LazyComponent />
          </Suspense>
        ) : (
          fallback
        )}
      </div>
    );
  };
}
