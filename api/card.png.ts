/**
 * @module api/card.png
 * GET `/api/card.png` — renders the 1200×630 InteractUp Editorial Speak Booth score card
 * to a real PNG server-side using `@resvg/resvg-js` and a bundled Inter Tight TTF
 * so WhatsApp, LinkedIn, X, and Instagram previews render reliably on Vercel.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import type { BoothLangCode } from '../src/core/booth-lang';
import { getCardLocale } from '../src/core/card-i18n';
import { parseCardParams, renderCardSvg } from '../src/core/card-params';
import { guardGetRequest, sendJson, type ApiHandler } from '../src/lib/http';
import { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

const CACHE_IMMUTABLE = 'public, max-age=86400, s-maxage=86400, immutable';

/** Injectable dependencies for testing `/api/card.png`. */
export interface CardPngHandlerDeps {
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly fontPath?: string;
}

function resolveFontPaths(lang?: BoothLangCode, override?: string): string[] {
  const fontsDir = path.join(process.cwd(), 'api', 'fonts');
  const scriptFile = getCardLocale(lang).fontFile;
  const candidates = [
    override,
    path.join(fontsDir, 'inter-tight-700.ttf'),
    scriptFile ? path.join(fontsDir, scriptFile) : undefined,
  ].filter((p): p is string => Boolean(p && existsSync(p)));
  return Array.from(new Set(candidates));
}

/** Renders a Speak Booth SVG string into a 1200×630 PNG buffer with bundled Latin + Indic fonts. */
export function renderCardPngBuffer(
  svg: string,
  fontPath?: string,
  lang?: BoothLangCode,
): Uint8Array {
  const fontFiles = resolveFontPaths(lang, fontPath);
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
      const params = parseCardParams(parsedUrl.searchParams);
      const svg = renderCardSvg(params);
      const png = await Promise.resolve(renderCardPngBuffer(svg, deps.fontPath, params.lang));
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
