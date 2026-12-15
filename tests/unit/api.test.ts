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
      raw = typeof chunk === 'string' ? chunk : '';
    },
  };
  await handler({ method, headers: {} }, res);
  return { status: res.statusCode, body: JSON.parse(raw) as unknown };
}

describe('api/health', () => {
  it('returns ok: true with boolean-only checks (never secret values) and rejects POST', async () => {
    const handler = createHealthHandler({
      env: {
        GEMINI_API_KEY: 'SUPER_SECRET_VALUE',
        CONTENT_SHEET_CSV_URL: 'https://docs.google.com/secret',
        CERT_SECRET: 'ANOTHER_SECRET',
        VERCEL_GIT_COMMIT_SHA: 'abcdef1234567890',
      },
      rateLimiter: new SlidingWindowRateLimiter(),
    });
    const ok = await invoke(handler, 'GET');
    expect(ok.status).toBe(200);
    const body = ok.body as HealthResponse;
    expect(body.ok).toBe(true);
    expect(body.checks).toEqual({
      contentSheet: true,
      enquiryWebhook: false,
      geminiCoach: true,
      certSecret: true,
    });
    expect(body.deployedAt).toBe('deploy-abcdef1');
    expect(JSON.stringify(body)).not.toContain('SUPER_SECRET_VALUE');
    expect(JSON.stringify(body)).not.toContain('ANOTHER_SECRET');

    const denied = await invoke(handler, 'POST');
    expect(denied.status).toBe(405);
  });

  it('works with default dependencies', async () => {
    const res = await invoke(createHealthHandler(), 'GET');
    expect(res.status).toBe(200);
    expect((res.body as HealthResponse).ok).toBe(true);
  });
});
