/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createContentHandler } from '../../api/content';
import { COMPETITIONS } from '../../src/content/programs';
import {
  AnnouncementRowSchema,
  CompetitionRowSchema,
  getBundledContent,
  validateSheetTab,
} from '../../src/core/content-sheet';
import { parseCsv } from '../../src/core/csv';
import { BulletinStrip } from '../../src/features/BulletinStrip/BulletinStrip';
import { fetchLiveContent } from '../../src/lib/api-client';
import type { ApiHandler, ApiResponse } from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function runGet(
  handler: ApiHandler,
  method = 'GET',
): Promise<{ status: number; headers: Record<string, string>; body: unknown }> {
  const headers: Record<string, string> = {};
  let raw = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader(name, val) {
      headers[name.toLowerCase()] = val;
    },
    end(chunk) {
      raw = typeof chunk === 'string' ? chunk : chunk ? Buffer.from(chunk).toString('utf8') : '';
    },
  };
  await handler({ method, headers: {} }, res);
  return { status: res.statusCode, headers, body: raw ? (JSON.parse(raw) as unknown) : null };
}

describe('core/csv & core/content-sheet', () => {
  it('parses quoted commas, escaped quotes, and embedded newlines cleanly', () => {
    const csv = [
      'name,tag,summary,href',
      '"Debate, ""Finals""",Debate,"Line 1\nLine 2",https://unstop.com/demo',
      '',
    ].join('\r\n');
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.['name']).toBe('Debate, "Finals"');
    expect(rows[0]?.['summary']).toBe('Line 1\nLine 2');
    expect(parseCsv('   ')).toEqual([]);
  });

  it('validates rows with Zod, drops invalid rows, and reports dropped counts', () => {
    const csv = [
      'name,tag,summary,href',
      'National Debate,Debate,Speak live on stage across India.,https://unstop.com/debate',
      'Bad Link,Debate,Unsafe non-https link.,http://insecure.example',
      ',,Missing fields,https://unstop.com/x',
    ].join('\n');
    const res = validateSheetTab(csv, CompetitionRowSchema);
    expect(res.items).toHaveLength(1);
    expect(res.dropped).toBe(2);

    const ann = validateSheetTab(
      'id,title,detail,href\na1,Weekend Batch,Free Saturday fluency session.,https://interactup.in',
      AnnouncementRowSchema,
    );
    expect(ann.items).toHaveLength(1);
    expect(ann.dropped).toBe(0);
  });
});

describe('GET /api/content', () => {
  it('returns bundled content when no env var is set and enforces 405 on POST', async () => {
    const prev = process.env['CONTENT_SHEET_CSV_URL'];
    delete process.env['CONTENT_SHEET_CSV_URL'];
    const handler = createContentHandler({ rateLimiter: new SlidingWindowRateLimiter() });

    const r405 = await runGet(handler, 'POST');
    expect(r405.status).toBe(405);

    const res = await runGet(handler);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toContain('s-maxage=300');
    expect(res.body).toMatchObject({
      ok: true,
      source: 'bundled',
      competitions: COMPETITIONS,
      announcements: [],
    });
    if (prev !== undefined) process.env['CONTENT_SHEET_CSV_URL'] = prev;
  });

  it('loads valid rows from sheet tabs, drops invalid rows, and falls back on timeout/network failure', async () => {
    const fetchFn = vi.fn((url: string) => {
      if (url.includes('sheet=competitions')) {
        return Promise.resolve({
          ok: true,
          text: () =>
            Promise.resolve(
              'name,tag,summary,href\nLive Hack,Hackathon,Pan-India build sprint.,https://unstop.com/hack\nBad,X,Short,http://bad',
            ),
        });
      }
      if (url.includes('sheet=announcements')) {
        return Promise.resolve({
          ok: true,
          text: () =>
            Promise.resolve(
              'id,title,detail,href\nann-1,Fluency Batch,Open for Saturday speakers.,https://interactup.in',
            ),
        });
      }
      return Promise.resolve({ ok: false, text: () => Promise.resolve('') });
    }) as unknown as typeof fetch;

    const okRes = await runGet(
      createContentHandler({
        sheetBaseUrl: 'https://docs.google.com/spreadsheets/d/demo/pub?output=csv',
        fetchFn,
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
    );
    expect(okRes.status).toBe(200);
    expect(okRes.body).toMatchObject({
      ok: true,
      source: 'sheet',
      dropped: { competitions: 1, announcements: 0, events: 0 },
    });

    // Timeout / abort falls back cleanly to bundled
    const slowFetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new Error('aborted'));
          });
        }),
    ) as unknown as typeof fetch;

    const timeoutRes = await runGet(
      createContentHandler({
        sheetBaseUrl: 'https://docs.google.com/spreadsheets/d/demo/pub?output=csv',
        fetchFn: slowFetch,
        timeoutMs: 15,
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
    );
    expect(timeoutRes.body).toMatchObject({ ok: true, source: 'bundled' });
  });
});

describe('fetchLiveContent & <BulletinStrip />', () => {
  it('hides when announcements are empty and renders live bulletin items when present', async () => {
    const failFetch = vi.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    expect((await fetchLiveContent(failFetch)).source).toBe('bundled');
    expect(getBundledContent().announcements).toEqual([]);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(getBundledContent()), { status: 200 }),
    );
    const { container } = render(<BulletinStrip />);
    expect(container.firstChild).toBeNull();
    cleanup();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ...getBundledContent(),
          source: 'sheet',
          announcements: [
            {
              id: 'b1',
              title: 'Weekend Fluency Circle',
              detail: 'Saturday 6 PM IST — open to all campuses.',
              href: 'https://interactup.in',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    render(<BulletinStrip />);
    expect(await screen.findByText('From the bulletin')).toBeTruthy();
    expect(screen.getByText('Weekend Fluency Circle')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Open/i }).getAttribute('href')).toBe(
      'https://interactup.in',
    );
  });
});
