/**
 * @module api/content
 * GET `/api/content` — reads published Google Sheet CSV tabs (`competitions`,
 * `announcements`, `events`) from `CONTENT_SHEET_CSV_URL`, validates every row
 * with Zod, drops invalid rows (reporting counts), caches 5 min at edge, and
 * falls back cleanly to bundled `src/content/` data with zero env vars.
 */
import {
  AnnouncementRowSchema,
  CompetitionRowSchema,
  EventRowSchema,
  getBundledContent,
  validateSheetTab,
  type ContentApiResponse,
} from '../src/core/content-sheet';
import { enforceRateLimit, sendJson, type ApiHandler } from '../src/lib/http';
import { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

const FETCH_TIMEOUT_MS = 5000;
const CACHE_HEADER = 'public, s-maxage=300, stale-while-revalidate=86400';

/** Injectable dependencies for testing `/api/content` without network access. */
export interface ContentHandlerDeps {
  readonly sheetBaseUrl?: string;
  readonly fetchFn?: typeof fetch;
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly timeoutMs?: number;
}

function buildTabUrl(baseUrl: string, tab: string): string {
  const sep = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${sep}sheet=${encodeURIComponent(tab)}`;
}

async function fetchTabCsv(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs: number,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);
  try {
    const res = await fetchFn(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseOptionalTab<T>(
  csv: string | null,
  schema: Parameters<typeof validateSheetTab<T>>[1],
): { readonly items: readonly T[]; readonly dropped: number } {
  return csv ? validateSheetTab(csv, schema) : { items: [], dropped: 0 };
}

async function loadSheetContent(
  baseUrl: string,
  fetchFn: typeof fetch,
  timeoutMs: number,
): Promise<ContentApiResponse> {
  const [compCsv, annCsv, evtCsv] = await Promise.all([
    fetchTabCsv(buildTabUrl(baseUrl, 'competitions'), fetchFn, timeoutMs),
    fetchTabCsv(buildTabUrl(baseUrl, 'announcements'), fetchFn, timeoutMs),
    fetchTabCsv(buildTabUrl(baseUrl, 'events'), fetchFn, timeoutMs),
  ]);
  if (compCsv === null && annCsv === null && evtCsv === null) {
    return getBundledContent();
  }
  const bundled = getBundledContent();
  const comp = parseOptionalTab(compCsv, CompetitionRowSchema);
  const ann = parseOptionalTab(annCsv, AnnouncementRowSchema);
  const evt = parseOptionalTab(evtCsv, EventRowSchema);

  return {
    ok: true,
    source: 'sheet',
    competitions: comp.items.length > 0 ? comp.items : bundled.competitions,
    announcements: ann.items,
    events: evt.items,
    dropped: {
      competitions: comp.dropped,
      announcements: ann.dropped,
      events: evt.dropped,
    },
  };
}

/** Creates the `GET /api/content` HTTP handler. */
export function createContentHandler(deps: ContentHandlerDeps = {}): ApiHandler {
  const limiter = deps.rateLimiter ?? new SlidingWindowRateLimiter();
  const timeoutMs = deps.timeoutMs ?? FETCH_TIMEOUT_MS;
  return async (req, res): Promise<void> => {
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, error: 'Method not allowed.' }, { Allow: 'GET' });
      return;
    }
    if (!enforceRateLimit(req, res, limiter)) return;
    const baseUrl = deps.sheetBaseUrl ?? process.env['CONTENT_SHEET_CSV_URL'];
    const payload = baseUrl
      ? await loadSheetContent(baseUrl, deps.fetchFn ?? fetch, timeoutMs)
      : getBundledContent();
    sendJson(res, 200, payload, { 'Cache-Control': CACHE_HEADER });
  };
}

export default createContentHandler();
