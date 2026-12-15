/**
 * Performance size-budget guard: asserts that the initial JS loaded by
 * `dist/index.html` (entry script + modulepreload chunks) stays <= 100 KB gzipped.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

const MAX_INITIAL_JS_GZIP_BYTES = 100 * 1024;

describe('dist initial JS size budget', () => {
  it('keeps initial entry JS referenced by dist/index.html <= 100 KB gzip', () => {
    const distDir = resolve(process.cwd(), 'dist');
    const htmlPath = resolve(distDir, 'index.html');
    if (!existsSync(htmlPath)) return;

    const html = readFileSync(htmlPath, 'utf8');
    const matches = [
      ...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g),
      ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/g),
    ];
    const uniquePaths = [...new Set(matches.map((m) => m[1]!).filter(Boolean))];
    expect(uniquePaths.length).toBeGreaterThanOrEqual(1);

    let totalGzip = 0;
    for (const rel of uniquePaths) {
      const filePath = resolve(distDir, rel.replace(/^\//, ''));
      const raw = readFileSync(filePath);
      totalGzip += gzipSync(raw, { level: 9 }).byteLength;
    }

    expect(totalGzip).toBeLessThanOrEqual(MAX_INITIAL_JS_GZIP_BYTES);
  });
});
