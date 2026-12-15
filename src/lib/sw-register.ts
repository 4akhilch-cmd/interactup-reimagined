/**
 * @module lib/sw-register
 * Registers the hand-written PWA service worker (`/sw.js`) strictly after
 * `window.load` so it never competes with first-paint resources.
 */

/** Registers `/sw.js` once the page has finished loading. Safe no-op in tests/SSR. */
export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  const register = (): void => {
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  };
  if (document.readyState === 'complete') {
    register();
    return;
  }
  window.addEventListener('load', register, { once: true });
}
