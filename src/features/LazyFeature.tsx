/**
 * @module features/LazyFeature
 * Code-splits interactive feature chunks with `React.lazy`, mounting each chunk
 * ONLY when its container comes within 1200 px of the viewport via
 * `IntersectionObserver` so below-the-fold JS never blocks first-screen TBT or CLS.
 */
import {
  lazy,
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
 * Once the page has loaded and the main thread is idle, fetches every feature chunk
 * in the background so a fast scroll never lands on an empty placeholder.
 */
function scheduleWarmUp(): void {
  if (warmScheduled || typeof window === 'undefined') return;
  warmScheduled = true;
  const run = (): void => {
    for (const load of warmLoaders) void load().catch(() => undefined);
  };
  const whenIdle = (): void => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 });
    else setTimeout(run, 0);
  };
  const afterLoad = (): void => {
    setTimeout(whenIdle, 2500);
  };
  if (document.readyState === 'complete') afterLoad();
  else window.addEventListener('load', afterLoad, { once: true });
}

/** Defers mounting until the element comes within 1200 px of the viewport. */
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
          setReady(true);
        }
      },
      { rootMargin: '1200px 0px' },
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
