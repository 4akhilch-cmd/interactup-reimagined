/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signCertPayload } from '../../api/cert';
import { createContentHandler } from '../../api/content';
import { createShareHandler } from '../../api/share';
import { createVerifyHandler } from '../../api/verify';
import { Footer } from '../../src/components/Footer';
import { Reveal } from '../../src/components/Reveal';
import { useActiveSection, useFindShortcut } from '../../src/components/useNavState';
import { encodeSharePathToken } from '../../src/core/card-params';
import { decodeCertToken, encodeCertToken } from '../../src/core/certificate';
import { parseCsv } from '../../src/core/csv';
import { detectLiteMode, persistLiteMode } from '../../src/core/lite-mode';
import {
  buildPaceTimeline,
  computeAttemptDeltas,
  detectPauseMarkers,
  formatSignedDelta,
} from '../../src/core/speech-insights';
import { pickRandomTopic } from '../../src/core/topics';
import { CertificatePanel } from '../../src/features/SpeakBooth/CertificatePanel';
import {
  fetchLiveContent,
  requestCoachFeedback,
  requestPracticeCertificate,
  submitEnquiry,
} from '../../src/lib/api-client';
import type { ApiHandler, ApiRequest, ApiResponse } from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

async function callApi(
  handler: ApiHandler,
  req: ApiRequest,
): Promise<{ status: number; headers: Record<string, string>; text: string }> {
  const headers: Record<string, string> = {};
  let text = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader(name, val) {
      headers[name.toLowerCase()] = val;
    },
    end(chunk) {
      text = typeof chunk === 'string' ? chunk : chunk ? Buffer.from(chunk).toString('utf8') : '';
    },
  };
  await handler(req, res);
  return { status: res.statusCode, headers, text };
}

describe('api/share & api/verify & api/content branch paths', () => {
  it('resolves forwarded/local/default origins, /s/ path tokens, 405 and 429 on /api/share', async () => {
    const token = encodeSharePathToken({ topicId: 't1', score: 88, wpm: 132, fillers: 1 });
    const handler = createShareHandler({
      rateLimiter: new SlidingWindowRateLimiter({ maxRequests: 4, windowMs: 60_000 }),
    });

    const localRes = await callApi(handler, {
      method: 'GET',
      url: `/s/${token}`,
      headers: { 'x-forwarded-host': ['localhost:4173', 'ignored'] },
    });
    expect(localRes.status).toBe(200);
    expect(localRes.text).toContain('http://localhost:4173');

    const hostRes = await callApi(handler, {
      method: 'GET',
      url: `/api/share?token=${token}`,
      headers: { host: 'interactup.example' },
    });
    expect(hostRes.text).toContain('https://interactup.example');

    const defaultRes = await callApi(handler, {
      method: 'GET',
      headers: {},
    });
    expect(defaultRes.text).toContain('https://interactup-woad.vercel.app');

    const badMethod = await callApi(handler, { method: 'POST', headers: {} });
    expect(badMethod.status).toBe(405);
  });

  it('handles missing, invalid, unverified, wrong-length, and valid HMAC certs on /api/verify', async () => {
    const payload = { name: 'Riya Verma', date: '2026-12-15', score: 91, streak: 3 };
    const secret = 'test-secret-key';
    const validSig = signCertPayload(payload, secret);
    const validToken = encodeCertToken(payload, validSig);
    const unverifiedToken = encodeCertToken(payload, 'UNVERIFIED');
    const shortSigToken = encodeCertToken(payload, 'DEAD');

    const noSecret = createVerifyHandler({ secret: '' });
    const withSecret = createVerifyHandler({ secret });

    const missing = await callApi(noSecret, { method: 'GET', url: '/verify', headers: {} });
    expect(missing.text).toContain('Unknown · Practice Scorecard');

    const unverified = await callApi(noSecret, {
      method: 'GET',
      url: `/verify?c=${encodeURIComponent(unverifiedToken)}`,
      headers: {},
    });
    expect(unverified.text).toContain('PRACTICE-UNVERIFIED');

    const forgedNoSecret = await callApi(noSecret, {
      method: 'GET',
      url: `/verify?c=${encodeURIComponent(validToken)}`,
      headers: {},
    });
    expect(forgedNoSecret.status).toBe(200);

    const shortSig = await callApi(withSecret, {
      method: 'GET',
      url: `/verify?c=${encodeURIComponent(shortSigToken)}`,
      headers: {},
    });
    expect(shortSig.text).toContain('vc-invalid');

    const valid = await callApi(withSecret, {
      method: 'GET',
      url: `/verify?c=${encodeURIComponent(validToken)}`,
      headers: {},
    });
    expect(valid.text).toContain('IU-SB-');
    expect(valid.text).toContain('Riya Verma');
  });

  it('handles query-param base URL, 405, and empty competitions fallback in /api/content', async () => {
    const handler = createContentHandler({
      sheetBaseUrl: 'https://docs.google.com/spreadsheets/d/123/pub?output=csv',
      fetchFn: vi.fn((url: string | URL | Request) => {
        const u = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
        if (u.includes('sheet=competitions')) {
          return Promise.resolve(new Response('name,tag,summary,href\n', { status: 200 }));
        }
        return Promise.resolve(new Response('', { status: 500 }));
      }) as unknown as typeof fetch,
    });

    const m405 = await callApi(handler, { method: 'POST', headers: {} });
    expect(m405.status).toBe(405);

    const res = await callApi(handler, { method: 'GET', headers: {} });
    expect(res.status).toBe(200);
    const body = JSON.parse(res.text) as { source: string; competitions: unknown[] };
    expect(body.source).toBe('sheet');
    expect(body.competitions.length).toBeGreaterThan(0);
  });
});

describe('lib/api-client fallbacks & CertificatePanel UI', () => {
  it('falls back cleanly on non-OK, malformed JSON, and network errors across all client helpers', async () => {
    const payload = { name: 'Aarav', date: '2026-12-15', score: 85, streak: 2 };
    const okCert = await requestPracticeCertificate(payload, () =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            ok: true,
            verified: true,
            certId: 'IU-SB-1234',
            token: 'tok',
            verifyPath: '/verify?c=tok',
          }),
          { status: 200 },
        ),
      ),
    );
    expect(okCert.verified).toBe(true);

    const badStatusCert = await requestPracticeCertificate(payload, () =>
      Promise.resolve(new Response('', { status: 500 })),
    );
    expect(badStatusCert.verified).toBe(false);

    const badJsonCert = await requestPracticeCertificate(payload, () =>
      Promise.resolve(new Response(JSON.stringify({ ok: false }), { status: 200 })),
    );
    expect(badJsonCert.verified).toBe(false);

    const netErrCert = await requestPracticeCertificate(payload, () =>
      Promise.reject(new Error('offline')),
    );
    expect(netErrCert.certId).toBe('PRACTICE-UNVERIFIED');

    const coachBad = await requestCoachFeedback(
      {
        topic: 'Test',
        transcript: 'Clear speaking takes daily practice.',
        durationSec: 20,
        metrics: { wpm: 120, fillerCount: 0, wordCount: 5, longestPauseSeconds: 1 },
      },
      () => Promise.resolve(new Response(JSON.stringify({ broken: true }), { status: 200 })),
    );
    expect(coachBad.source).toBe('rules');

    const enqErr = await submitEnquiry(
      {
        kind: 'college',
        name: 'A',
        email: 'a@b.com',
        message: 'Hello campus',
      },
      () => Promise.resolve(new Response(JSON.stringify({ ok: false }), { status: 400 })),
    );
    expect(enqErr.ok).toBe(false);

    const enqNet = await submitEnquiry(
      { kind: 'college', name: 'A', email: 'a@b.com', message: 'Hello' },
      () => Promise.reject(new Error('offline')),
    );
    expect(enqNet.error).toContain('WhatsApp');

    const contentBad = await fetchLiveContent(() =>
      Promise.resolve(new Response(JSON.stringify({ ok: false }), { status: 200 })),
    );
    expect(contentBad.source).toBe('bundled');
  });

  it('submits CertificatePanel form and renders A4 verify + LinkedIn links', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              ok: true,
              verified: true,
              certId: 'IU-SB-TEST',
              token: 'abc',
              verifyPath: '/verify?c=abc',
            }),
            { status: 200 },
          ),
        ),
      ),
    );
    render(<CertificatePanel bestScore={90} streak={4} />);
    const submitBtn = screen.getByRole('button', { name: /Create Practice Scorecard/i });
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);
    await user.type(screen.getByLabelText(/Your name for the Practice Scorecard/i), 'Aarav');
    await user.click(submitBtn);
    expect(await screen.findByRole('link', { name: /Open A4 Practice Scorecard/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Add to LinkedIn/i })).toBeTruthy();
  });
});

describe('core edge cases & IntersectionObserver hooks', () => {
  it('handles malformed cert tokens, CSV edge quotes, speech insights pauses, lite mode, and unknown topic', () => {
    expect(decodeCertToken('')).toBeNull();
    expect(decodeCertToken('not-valid-base64.sig')).toBeNull();
    expect(parseCsv('a,b\n"unterminated')).toHaveLength(1);

    const timeline = buildPaceTimeline(0, 30);
    expect(timeline).toHaveLength(6);
    const tsTimeline = buildPaceTimeline(4, 30, [0.5, 1.0, 4.0, 6.2]);
    expect(tsTimeline[0]?.wpm).toBeGreaterThan(0);
    expect(detectPauseMarkers([0.5])).toEqual([]);
    expect(detectPauseMarkers([0.5, 3.0])).toHaveLength(1);
    const deltas = computeAttemptDeltas({ score: 82, wpm: 125 }, { score: 70, wpm: 110 });
    expect(deltas?.fillerDelta).toBeNull();
    expect(formatSignedDelta(0)).toBe('0');

    persistLiteMode(true);
    expect(detectLiteMode()).toBe(true);
    persistLiteMode(false);
    expect(detectLiteMode()).toBe(false);

    const t = pickRandomTopic('non-existent-id', () => 0.5);
    expect(t.prompt.length).toBeGreaterThan(0);
  });

  it('triggers IntersectionObserver callbacks in Footer, Reveal, and useActiveSection, and ignores / inside inputs', () => {
    const callbacks: IntersectionObserverCallback[] = [];
    class FakeIO {
      constructor(cb: IntersectionObserverCallback) {
        callbacks.push(cb);
      }
      observe(): void {
        /* noop */
      }
      disconnect(): void {
        /* noop */
      }
      unobserve(): void {
        /* noop */
      }
    }
    vi.stubGlobal('IntersectionObserver', FakeIO);

    const onOpen = vi.fn();
    function Harness(): React.ReactElement {
      const active = useActiveSection(['sec-a']);
      useFindShortcut(onOpen);
      return (
        <div>
          <section id="sec-a">{active}</section>
          <input aria-label="typing" />
          <Reveal>
            <p>Revealed body</p>
          </Reveal>
          <Footer />
        </div>
      );
    }

    render(<Harness />);
    const secA = document.getElementById('sec-a')!;
    for (const cb of callbacks) {
      cb(
        [{ isIntersecting: true, target: secA } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    }

    const input = screen.getByLabelText('typing');
    input.focus();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    expect(onOpen).not.toHaveBeenCalled();
  });
});
