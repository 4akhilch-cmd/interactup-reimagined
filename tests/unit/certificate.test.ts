import { describe, expect, it } from 'vitest';
import { createCertHandler } from '../../api/cert';
import { createVerifyHandler } from '../../api/verify';
import { buildLinkedInCertUrl, encodeCertToken } from '../../src/core/certificate';
import type { ApiHandler, ApiResponse } from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

async function runApi(
  handler: ApiHandler,
  req: { method: string; url?: string; body?: unknown },
): Promise<{ status: number; body: string }> {
  let body = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader: () => undefined,
    end(c) {
      body = typeof c === 'string' ? c : '';
    },
  };
  await handler({ ...req, headers: {} }, res);
  return { status: res.statusCode, body };
}

describe('POST /api/cert, GET /verify & LinkedIn URL', () => {
  const payload = { name: 'Asha Rao', date: '2026-12-15', score: 88, streak: 3 };

  it('signs with CERT_SECRET, verifies valid tokens, and rejects tampered tokens', async () => {
    const secret = 'test-signing-secret';
    const certRes = await runApi(
      createCertHandler({ secret, rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'POST', body: payload },
    );
    expect(certRes.status).toBe(200);
    const issued = JSON.parse(certRes.body) as {
      ok: boolean;
      verified: boolean;
      certId: string;
      token: string;
      verifyPath: string;
    };
    expect(issued.verified).toBe(true);
    expect(issued.certId.startsWith('IU-SB-')).toBe(true);

    const verifyOk = await runApi(
      createVerifyHandler({ secret, rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'GET', url: issued.verifyPath },
    );
    expect(verifyOk.status).toBe(200);
    expect(verifyOk.body).toContain('Valid · Verified Practice Scorecard');
    expect(verifyOk.body).toContain(
      'A verified record of a Speak Booth practice round — not an InteractUp award.',
    );
    expect(verifyOk.body).toContain('Asha Rao');

    // Tampered token fails HMAC check and is rejected (does not render tampered score)
    const tampered = encodeCertToken({ ...payload, score: 100 }, '0000000000000000');
    const verifyBad = await runApi(
      createVerifyHandler({ secret, rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'GET', url: `/verify?c=${encodeURIComponent(tampered)}` },
    );
    expect(verifyBad.body).toContain('Tampered · Signature Mismatch');
    expect(verifyBad.body).not.toContain('100/100');

    // Missing token returns Unknown
    const verifyMissing = await runApi(
      createVerifyHandler({ secret, rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'GET', url: '/verify' },
    );
    expect(verifyMissing.body).toContain('Unknown · Practice Scorecard');
  });

  it('labels records as Unknown when CERT_SECRET is unset and builds official LinkedIn Practice Scorecard URL', async () => {
    const prev = process.env['CERT_SECRET'];
    delete process.env['CERT_SECRET'];
    const res = await runApi(createCertHandler({ rateLimiter: new SlidingWindowRateLimiter() }), {
      method: 'POST',
      body: payload,
    });
    const issued = JSON.parse(res.body) as {
      verified: boolean;
      certId: string;
      verifyPath: string;
    };
    expect(issued.verified).toBe(false);
    expect(issued.certId).toBe('PRACTICE-UNVERIFIED');

    const verifyRes = await runApi(
      createVerifyHandler({ rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'GET', url: issued.verifyPath },
    );
    expect(verifyRes.body).toContain('Unknown · Practice Scorecard');

    const li = buildLinkedInCertUrl(
      payload,
      issued.certId,
      `https://interactup-woad.vercel.app${issued.verifyPath}`,
    );
    expect(li).toContain('https://www.linkedin.com/profile/add?');
    expect(li).toContain('startTask=CERTIFICATION_NAME');
    expect(li).toContain('Practice+Scorecard');
    expect(li).toContain('organizationName=InteractUp');
    if (prev !== undefined) process.env['CERT_SECRET'] = prev;
  });
});
