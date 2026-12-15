/**
 * @module lib/sw-register
 * Registers the hand-written PWA service worker (`/sw.js`) strictly after
 * `window.load` so it never competes with first-paint resources.
 */

import { detectLiteMode } from '../core/lite-mode';

/** Registers `/sw.js` once the page has finished loading. Skips precache in Lite mode. */
export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (detectLiteMode()) return;
  const register = (): void => {
    void navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .catch(() => undefined);
  };
  if (document.readyState === 'complete') {
    register();
    return;
  }
  window.addEventListener('load', register, { once: true });
}
