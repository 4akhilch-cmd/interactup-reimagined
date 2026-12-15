/**
 * @module api/card
 * GET `/api/card` — renders a shareable 1200×630 InteractUp Editorial Speak Booth
 * score card SVG from clamped query params (`topicId`, `score`, `wpm`, `fillers`).
 */
import { parseCardParams, renderCardSvg } from '../src/core/card-params';
import { createTextGetHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

/** Injectable dependencies for testing `/api/card`. */
export interface CardHandlerDeps {
  readonly rateLimiter?: SlidingWindowRateLimiter;
}

/** Creates the `GET /api/card` HTTP handler. */
export function createCardHandler(deps: CardHandlerDeps = {}): ApiHandler {
  return createTextGetHandler({
    contentType: 'image/svg+xml; charset=utf-8',
    headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400, immutable' },
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: (req) => {
      const parsedUrl = new URL(req.url ?? '/api/card', 'https://interactup.in');
      return renderCardSvg(parseCardParams(parsedUrl.searchParams));
    },
  });
}

export default createCardHandler();
