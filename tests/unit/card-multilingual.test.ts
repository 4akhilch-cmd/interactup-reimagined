import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createCardPngHandler, renderCardPngBuffer } from '../../api/card.png';
import { createCardHandler } from '../../api/card';
import type { BoothLangCode } from '../../src/core/booth-lang';
import { CARD_LOCALES, getCardLocale } from '../../src/core/card-i18n';
import {
  decodeSharePathToken,
  encodeSharePathToken,
  parseCardParams,
  renderCardSvg,
} from '../../src/core/card-params';

const INDIC_LANGS: readonly BoothLangCode[] = [
  'hi-IN',
  'ta-IN',
  'te-IN',
  'bn-IN',
  'mr-IN',
  'kn-IN',
];

const MAX_PNG_BYTES = 150 * 1024;

function readCmapFormat4(buf: Buffer, offset: number): Set<number> {
  const covered = new Set<number>();
  const segCount = buf.readUInt16BE(offset + 6) / 2;
  const endOffset = offset + 14;
  const startOffset = endOffset + segCount * 2 + 2;
  for (let i = 0; i < segCount; i += 1) {
    const endCode = buf.readUInt16BE(endOffset + i * 2);
    const startCode = buf.readUInt16BE(startOffset + i * 2);
    if (startCode === 0xffff && endCode === 0xffff) break;
    for (let cp = startCode; cp <= endCode; cp += 1) covered.add(cp);
  }
  return covered;
}

function readCmapFormat12(buf: Buffer, offset: number): Set<number> {
  const covered = new Set<number>();
  const nGroups = buf.readUInt32BE(offset + 12);
  for (let i = 0; i < nGroups; i += 1) {
    const g = offset + 16 + i * 12;
    const start = buf.readUInt32BE(g);
    const end = buf.readUInt32BE(g + 4);
    for (let cp = start; cp <= end; cp += 1) covered.add(cp);
  }
  return covered;
}

function readTtfCoveredCodePoints(ttfPath: string): Set<number> {
  const buf = readFileSync(ttfPath);
  const numTables = buf.readUInt16BE(4);
  let cmapOffset = 0;
  for (let i = 0; i < numTables; i += 1) {
    const entry = 12 + i * 16;
    if (buf.subarray(entry, entry + 4).toString('ascii') === 'cmap') {
      cmapOffset = buf.readUInt32BE(entry + 8);
      break;
    }
  }
  if (!cmapOffset) return new Set();
  const numSubtables = buf.readUInt16BE(cmapOffset + 2);
  const all = new Set<number>();
  for (let i = 0; i < numSubtables; i += 1) {
    const subOffset = cmapOffset + buf.readUInt32BE(cmapOffset + 4 + i * 8 + 4);
    const fmt = buf.readUInt16BE(subOffset);
    const set =
      fmt === 4
        ? readCmapFormat4(buf, subOffset)
        : fmt === 12
          ? readCmapFormat12(buf, subOffset)
          : null;
    if (set) {
      for (const cp of set) all.add(cp);
    }
  }
  return all;
}

function uniqueScriptCodePoints(text: string): number[] {
  const set = new Set<number>();
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined && cp > 0x007f && cp !== 0x2014 && cp !== 0x00b7 && cp !== 0x2013) {
      set.add(cp);
    }
  }
  return Array.from(set);
}

describe('multilingual /api/card(.png)', () => {
  it('bundles Noto Sans TTFs with 100% glyph coverage (zero tofu) for all 6 Indic languages', () => {
    for (const lang of INDIC_LANGS) {
      const locale = getCardLocale(lang);
      expect(locale.fontFile).toBeTruthy();
      const ttfPath = path.join(process.cwd(), 'api', 'fonts', locale.fontFile ?? '');
      const covered = readTtfCoveredCodePoints(ttfPath);
      const allText = [
        locale.header,
        locale.weekPrefix,
        ...Object.values(locale.categoryPrompts),
      ].join(' ');
      const expected = uniqueScriptCodePoints(allText);
      const matched = expected.filter((cp) => covered.has(cp));
      expect(expected.length).toBeGreaterThan(15);
      expect(matched.length).toBe(expected.length);
    }
  });

  it('renders crisp 1200x630 PNGs under 150 KB for English and every Indic language', () => {
    const enParams = parseCardParams(
      new URLSearchParams('topicId=stage-2&score=86&wpm=132&fillers=0'),
    );
    const enPng = renderCardPngBuffer(renderCardSvg(enParams), undefined, 'en-IN');
    expect(enPng.byteLength).toBeGreaterThan(10_000);
    expect(enPng.byteLength).toBeLessThan(MAX_PNG_BYTES);

    for (const lang of INDIC_LANGS) {
      const token = encodeSharePathToken({
        topicId: 'stage-2',
        score: 88,
        wpm: 134,
        fillers: 0,
        week: 51,
        lang,
      });
      const params = decodeSharePathToken(token);
      expect(params.lang).toBe(lang);

      const svg = renderCardSvg(params);
      const locale = CARD_LOCALES[lang];
      const firstWord = locale.categoryPrompts['Stage & Fear'].split(' ')[0] ?? '';
      expect(svg).toContain(locale.weekPrefix);
      expect(svg).toContain(firstWord);

      const png = renderCardPngBuffer(svg, undefined, lang);
      expect(png[0]).toBe(0x89);
      expect(png[1]).toBe(0x50);
      expect(png.byteLength).toBeGreaterThan(10_000);
      expect(png.byteLength).toBeLessThan(MAX_PNG_BYTES);
      expect(Buffer.compare(Buffer.from(png), Buffer.from(enPng))).not.toBe(0);
    }
  });

  it('serves immutable cache headers on both /api/card and /api/card.png', async () => {
    const svgHeaders: Record<string, string> = {};
    await createCardHandler()(
      { method: 'GET', url: '/api/card?topicId=stage-2&score=88&lang=hi-IN', headers: {} },
      {
        statusCode: 0,
        setHeader: (k: string, v: string) => {
          svgHeaders[k] = v;
        },
        end: () => undefined,
      },
    );
    expect(svgHeaders['Cache-Control']).toContain('immutable');

    const pngHeaders: Record<string, string> = {};
    await createCardPngHandler()(
      {
        method: 'GET',
        url: '/api/card.png?topicId=stage-2&score=88&lang=ta-IN',
        headers: {},
      },
      {
        statusCode: 0,
        setHeader: (k: string, v: string) => {
          pngHeaders[k] = v;
        },
        end: () => undefined,
      },
    );
    expect(pngHeaders['Cache-Control']).toContain('immutable');
  });
});
