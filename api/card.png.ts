/**
 * @module api/card.png
 * GET `/api/card.png` — renders the 1200×630 Paper + Poster Speak Booth score card
 * to a real PNG server-side using `@resvg/resvg-js` and a bundled Inter Tight TTF
 * so WhatsApp, LinkedIn, X, and Instagram previews render reliably on Vercel.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { parseCardParams, renderCardSvg } from '../src/core/card-params';
import { guardGetRequest, sendJson, type ApiHandler } from '../src/lib/http';
import { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

const CACHE_IMMUTABLE = 'public, s-maxage=86400, immutable';

/** Injectable dependencies for testing `/api/card.png`. */
export interface CardPngHandlerDeps {
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly fontPath?: string;
}

function resolveFontPath(override?: string): string[] {
  const candidates = [
    override,
    path.join(process.cwd(), 'api', 'fonts', 'inter-tight-700.ttf'),
  ].filter((p): p is string => Boolean(p && existsSync(p)));
  return candidates;
}

/** Renders a Speak Booth SVG string into a 1200×630 PNG buffer. */
export function renderCardPngBuffer(svg: string, fontPath?: string): Uint8Array {
  const fontFiles = resolveFontPath(fontPath);
  const styledSvg = svg.replaceAll('system-ui,sans-serif', 'Inter Tight');
  const resvg = new Resvg(styledSvg, {
    font: {
      fontFiles,
      loadSystemFonts: fontFiles.length === 0,
      defaultFontFamily: 'Inter Tight',
    },
  });
  return resvg.render().asPng();
}

/** Creates the `GET /api/card.png` HTTP handler. */
export function createCardPngHandler(deps: CardPngHandlerDeps = {}): ApiHandler {
  const limiter = deps.rateLimiter ?? new SlidingWindowRateLimiter();
  return async (req, res): Promise<void> => {
    if (!guardGetRequest(req, res, limiter)) return;
    try {
      const parsedUrl = new URL(req.url ?? '/api/card.png', 'https://interactup-woad.vercel.app');
      const svg = renderCardSvg(parseCardParams(parsedUrl.searchParams));
      const png = await Promise.resolve(renderCardPngBuffer(svg, deps.fontPath));
      res.statusCode = 200;
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', CACHE_IMMUTABLE);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.end(png);
    } catch {
      sendJson(res, 500, { ok: false, error: 'Internal server error.' });
    }
  };
}

export default createCardPngHandler();
