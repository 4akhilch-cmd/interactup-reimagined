/**
 * @module hooks/useAudience
 * Shared audience lens context synced with `localStorage` (`iu-audience`) and
 * the `?for=` URL query parameter so sections and features stay aligned.
 */
import {
  createContext,
  createElement,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { Audience } from '../content/programs';
import { LiteModeBar } from '../features/LiteModeBar/LiteModeBar';
import { registerServiceWorker } from '../lib/sw-register';

const STORAGE_KEY = 'iu-audience';
const QUERY_PARAM = 'for';
const VALID_AUDIENCES = new Set<string>(['student', 'college', 'company', 'founder']);

/** Value exposed by {@link useAudience}. */
export interface AudienceContextValue {
  readonly audience: Audience | null;
  readonly setAudience: (next: Audience | null) => void;
}

/** Props for {@link AudienceProvider}. */
export interface AudienceProviderProps {
  readonly children: ReactNode;
}

const DEFAULT_VALUE: AudienceContextValue = {
  audience: null,
  setAudience: () => undefined,
};

const AudienceContext = createContext<AudienceContextValue>(DEFAULT_VALUE);

/** Parses an arbitrary string into a valid {@link Audience}, or `null` if unknown. */
export function parseAudience(raw: string | null | undefined): Audience | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  return VALID_AUDIENCES.has(normalized) ? (normalized as Audience) : null;
}

/** Reads the initial audience from `?for=` first, falling back to `localStorage`. */
function readInitialAudience(): Audience | null {
  const fromQuery = parseAudience(new URLSearchParams(window.location.search).get(QUERY_PARAM));
  if (fromQuery) {
    writeStorage(fromQuery);
    return fromQuery;
  }
  return readStorage();
}

/** Safely reads the stored audience from `localStorage`. */
function readStorage(): Audience | null {
  try {
    return parseAudience(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Safely persists or clears the audience in `localStorage`. */
function writeStorage(next: Audience | null): void {
  try {
    if (next) {
      window.localStorage.setItem(STORAGE_KEY, next);
      return;
    }
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage may be unavailable in private browsing modes.
  }
}

/** Updates the `?for=` query parameter in place without triggering a reload. */
function syncUrlParam(next: Audience | null): void {
  const url = new URL(window.location.href);
  if (next) {
    url.searchParams.set(QUERY_PARAM, next);
  } else {
    url.searchParams.delete(QUERY_PARAM);
  }
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

/**
 * Provides the selected visitor audience to the application tree.
 * @param props - Children wrapped by the audience context.
 * @returns The audience context provider element.
 */
export function AudienceProvider({ children }: AudienceProviderProps): ReactElement {
  const [audience, setAudienceState] = useState<Audience | null>(readInitialAudience);

  useEffect(() => {
    registerServiceWorker();
  }, []);

  const setAudience = useCallback((next: Audience | null) => {
    setAudienceState(next);
    writeStorage(next);
    syncUrlParam(next);
  }, []);

  const value = useMemo<AudienceContextValue>(
    () => ({ audience, setAudience }),
    [audience, setAudience],
  );

  return createElement(
    AudienceContext,
    { value },
    createElement(Fragment, null, children, createElement(LiteModeBar)),
  );
}

/**
 * Reads and updates the active InteractUp visitor audience.
 * @returns The active audience and setter function.
 */
export function useAudience(): AudienceContextValue {
  return useContext(AudienceContext);
}
