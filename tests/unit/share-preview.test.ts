import { describe, expect, it } from 'vitest';
import { createCardPngHandler } from '../../api/card.png';
import { createShareHandler } from '../../api/share';
import { decodeSharePathToken, encodeSharePathToken } from '../../src/core/card-params';
import type { ApiHandler, ApiResponse } from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

async function runBin(
  handler: ApiHandler,
  req: { method: string; url?: string; headers?: Record<string, string> },
): Promise<{ status: number; headers: Record<string, string>; chunk: string | Uint8Array }> {
  const headers: Record<string, string> = {};
  let chunk: string | Uint8Array = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    end(c) {
      chunk = c ?? '';
    },
  };
  await handler({ method: req.method, url: req.url, headers: req.headers ?? {} }, res);
  return { status: res.statusCode, headers, chunk };
}

describe('GET /api/card.png & GET /s/:token (/api/share)', () => {
  it('renders a valid 1200x630 PNG with immutable cache headers and rejects POST', async () => {
    const handler = createCardPngHandler({ rateLimiter: new SlidingWindowRateLimiter() });
    const r405 = await runBin(handler, { method: 'POST' });
    expect(r405.status).toBe(405);

    const res = await runBin(handler, {
      method: 'GET',
      url: '/api/card.png?topicId=stage-1&score=86&wpm=132&fillers=0&streak=4',
    });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['cache-control']).toContain('s-maxage=86400');
    expect(res.headers['cache-control']).toContain('immutable');
    expect(res.chunk instanceof Uint8Array).toBe(true);

    const buf = Buffer.from(res.chunk as Uint8Array);
    // PNG magic signature + IHDR width (1200) and height (630)
    expect(buf.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);
  });

  it('serves /s/:token HTML with absolute PNG og:image, og:title, twitter:card and redirect', async () => {
    const token = encodeSharePathToken({
      topicId: 'stage-1',
      score: 86,
      wpm: 132,
      fillers: 1,
      streak: 3,
    });
    const decoded = decodeSharePathToken(token);
    expect(decoded.score).toBe(86);
    expect(decoded.streak).toBe(3);

    const handler = createShareHandler({
      origin: 'https://interactup-woad.vercel.app',
      rateLimiter: new SlidingWindowRateLimiter(),
    });
    const res = await runBin(handler, { method: 'GET', url: `/api/share?token=${token}` });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    const html = String(res.chunk);
    expect(html).toContain(
      'property="og:image" content="https://interactup-woad.vercel.app/api/card.png?',
    );
    expect(html).toContain('I scored 86 at the InteractUp Speak Booth');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain(
      'http-equiv="refresh" content="0;url=https://interactup-woad.vercel.app/?card=',
    );
  });
});
