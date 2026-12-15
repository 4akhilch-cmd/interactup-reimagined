/**
 * @module api/share
 * GET `/s/:token` (rewritten to `/api/share?token=:token`) — serves a tiny HTML
 * document with absolute PNG Open Graph & Twitter Card tags and an instant
 * meta-refresh redirect to `/?card=...` so WhatsApp, LinkedIn, and X show rich previews.
 */
import { decodeSharePathToken, renderSharePreviewHtml } from '../src/core/card-params';
import { createTextGetHandler, type ApiHandler, type ApiRequest } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

const DEFAULT_ORIGIN = 'https://interactup-woad.vercel.app';

/** Injectable dependencies for testing `/api/share` (`/s/:token`). */
export interface ShareHandlerDeps {
  readonly origin?: string;
  readonly rateLimiter?: SlidingWindowRateLimiter;
}

function resolveOrigin(req: ApiRequest, fallback: string): string {
  const rawHost = req.headers['x-forwarded-host'] ?? req.headers['host'];
  const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;
  if (!host) return fallback;
  const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https';
  return `${proto}://${host}`;
}

/** Creates the `GET /s/:token` (`/api/share`) HTML preview handler. */
export function createShareHandler(deps: ShareHandlerDeps = {}): ApiHandler {
  return createTextGetHandler({
    contentType: 'text/html; charset=utf-8',
    headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: (req) => {
      const origin = deps.origin ?? resolveOrigin(req, DEFAULT_ORIGIN);
      const parsed = new URL(req.url ?? '/api/share', origin);
      const token =
        parsed.searchParams.get('token') ??
        (parsed.pathname.startsWith('/s/') ? parsed.pathname.slice(3) : '');
      const params = decodeSharePathToken(token);
      return renderSharePreviewHtml(params, origin);
    },
  });
}

export default createShareHandler();
