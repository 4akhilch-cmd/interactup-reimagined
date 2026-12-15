import { describe, expect, it } from 'vitest';
import { createHealthHandler, type HealthResponse } from '../../api/health';
import type { ApiHandler, ApiResponse } from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

async function invoke(
  handler: ApiHandler,
  method: 'GET' | 'POST',
): Promise<{ status: number; body: unknown }> {
  let raw = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader: () => undefined,
    end(chunk) {
      raw = chunk ?? '';
    },
  };
  await handler({ method, headers: {} }, res);
  return { status: res.statusCode, body: JSON.parse(raw) as unknown };
}

describe('api/health', () => {
  it('returns ok: true for GET and rejects POST', async () => {
    const handler = createHealthHandler({ rateLimiter: new SlidingWindowRateLimiter() });
    const ok = await invoke(handler, 'GET');
    expect(ok.status).toBe(200);
    expect(ok.body as HealthResponse).toEqual({ ok: true });

    const denied = await invoke(handler, 'POST');
    expect(denied.status).toBe(405);
  });

  it('works with default dependencies', async () => {
    const res = await invoke(createHealthHandler(), 'GET');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
