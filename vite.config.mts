/**
 * @file Vite build and dev-server configuration.
 * In `npm run dev`, mounts the Vercel serverless handlers in `api/` at
 * `/api/*` and hydrates optional server-only env vars from `.env`.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import type { ApiHandler } from './src/lib/http';

/** Add every `api/<name>.ts` route here so `npm run dev` serves it. */
const API_ROUTES = new Set([
  'health',
  'coach',
  'enquiry',
  'card',
  'card.png',
  'share',
  'cert',
  'verify',
  'events.ics',
  'content',
]);
const SERVER_ENV_KEYS = [
  'GEMINI_API_KEY',
  'ENQUIRY_WEBHOOK_URL',
  'CONTENT_SHEET_CSV_URL',
  'CERT_SECRET',
] as const;

function hydrateServerEnv(mode: string): void {
  const loaded = loadEnv(mode, process.cwd(), '');
  for (const key of SERVER_ENV_KEYS) {
    if (!process.env[key] && loaded[key]) {
      process.env[key] = loaded[key];
    }
  }
}

/** Vite dev plugin that mounts `api/<route>.ts` at `/api/<route>`. */
function localApiPlugin(mode: string): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      hydrateServerEnv(mode);
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0] ?? '';
        if (!pathname.startsWith('/api/')) {
          next();
          return;
        }
        const route = pathname.slice('/api/'.length);
        if (!API_ROUTES.has(route)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, error: 'Not found.' }));
          return;
        }
        void (async () => {
          try {
            const mod = (await server.ssrLoadModule(`/api/${route}.ts`)) as {
              default?: ApiHandler;
            };
            if (typeof mod.default !== 'function') {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: false, error: 'API handler unavailable.' }));
              return;
            }
            await mod.default(req, res);
          } catch {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: 'Internal server error.' }));
          }
        })();
      });
    },
  };
}

const HERO_PRELOAD_FONTS = [
  'anton-latin-400-normal',
  'instrument-serif-latin-400-normal',
  'instrument-serif-latin-400-italic',
  'inter-tight-latin-400-normal',
] as const;

/** Preloads the hero Latin woff2 fonts in production builds so first paint has zero font-swap CLS. */
function preloadDisplayFontPlugin(): Plugin {
  return {
    name: 'preload-display-font',
    transformIndexHtml(_html, ctx) {
      const bundle = ctx.bundle;
      if (!bundle) return [];
      const keys = Object.keys(bundle);
      const matched = HERO_PRELOAD_FONTS.map((needle) =>
        keys.find((key) => key.includes(needle) && key.endsWith('.woff2')),
      ).filter((key): key is string => Boolean(key));
      return matched.map((fontKey) => ({
        tag: 'link',
        attrs: {
          rel: 'preload',
          href: `/${fontKey}`,
          as: 'font',
          type: 'font/woff2',
          crossorigin: '',
        },
        injectTo: 'head',
      }));
    },
  };
}

/** Resolves Vercel-style clean URLs (`/case-study` -> `/case-study.html`) in dev & preview. */
function cleanUrlsPlugin(): Plugin {
  const rewrite = (rootDir: string) => (req: { url?: string }, _res: unknown, next: () => void) => {
    const raw = req.url ?? '';
    const [pathname = '', query = ''] = raw.split('?');
    if (pathname === '/verify') {
      req.url = query ? `/api/verify?${query}` : '/api/verify';
      next();
      return;
    }
    if (
      pathname.length > 1 &&
      !pathname.startsWith('/api/') &&
      !pathname.startsWith('/@') &&
      !pathname.includes('.')
    ) {
      const candidate = `${pathname.replace(/\/+$/, '')}.html`;
      if (existsSync(join(rootDir, candidate.slice(1)))) {
        req.url = query ? `${candidate}?${query}` : candidate;
      }
    }
    next();
  };
  return {
    name: 'clean-urls',
    configureServer(server) {
      server.middlewares.use(rewrite(join(process.cwd(), 'public')));
      server.middlewares.use(rewrite(process.cwd()));
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite(join(process.cwd(), 'dist')));
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), cleanUrlsPlugin(), localApiPlugin(mode), preloadDisplayFontPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: {
        main: 'index.html',
        chapterKit: 'chapter-kit.html',
      },
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
            {
              name: 'zod-vendor',
              test: /node_modules[\\/]zod[\\/]/,
            },
          ],
        },
      },
    },
  },
}));
