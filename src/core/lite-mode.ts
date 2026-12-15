/**
 * @module core/lite-mode
 * Auto-detects data-saver / slow-2g / 2g connections (`navigator.connection`)
 * and manages user override in `localStorage` (`iu-lite-mode`) + `data-lite` on `<html>`.
 */

/** LocalStorage key persisting manual Lite mode toggle (`'on'` | `'off'`). */
export const LITE_MODE_STORAGE_KEY = 'iu-lite-mode';

/** Minimal Network Information API surface used for Lite mode auto-detection. */
export interface NetworkInfoLike {
  readonly saveData?: boolean;
  readonly effectiveType?: string;
}

/** Reads `navigator.connection` safely across browsers. */
export function getNetworkInfo(): NetworkInfoLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { connection?: NetworkInfoLike }).connection;
}

/** Returns true if Lite mode should be enabled from saved preference or slow/save-data network. */
export function detectLiteMode(conn: NetworkInfoLike | undefined = getNetworkInfo()): boolean {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LITE_MODE_STORAGE_KEY);
      if (saved === 'on') return true;
      if (saved === 'off') return false;
    }
  } catch {
    // Ignore storage access errors.
  }
  if (!conn) return false;
  return (
    (conn.saveData ?? false) || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g'
  );
}

/** Persists the user's explicit Lite mode preference. */
export function persistLiteMode(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LITE_MODE_STORAGE_KEY, enabled ? 'on' : 'off');
    }
  } catch {
    // Ignore private-mode quota errors.
  }
}

/** Applies or removes `data-lite="true"` on `<html>` to activate Lite CSS rules. */
export function applyLiteAttribute(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  if (enabled) document.documentElement.dataset['lite'] = 'true';
  else delete document.documentElement.dataset['lite'];
}
