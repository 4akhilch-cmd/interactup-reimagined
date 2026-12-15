import { describe, expect, it, vi } from 'vitest';

const mockGenerateContent = vi.fn();
vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    readonly models = { generateContent: mockGenerateContent };
  },
}));

import { createCardHandler } from '../../api/card';
import { createCoachHandler } from '../../api/coach';
import { createEnquiryHandler } from '../../api/enquiry';
import { createEventsIcsHandler } from '../../api/events.ics';
import { LINKS } from '../../src/content/links';
import { COMPETITIONS } from '../../src/content/programs';
import {
  buildCardImageUrl,
  encodeCardToken,
  parseCardParams,
  renderCardSvg,
} from '../../src/core/card-params';
import {
  buildCoachPrompt,
  buildRulesCoachFallback,
  stripToPlainText,
} from '../../src/core/coach-prompt';
import { buildCalendarFeed } from '../../src/core/ics';
import { requestCoachFeedback, submitEnquiry } from '../../src/lib/api-client';
import type { ApiHandler, ApiResponse } from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

interface RawRes {
  status: number;
  headers: Record<string, string>;
  body: string;
}

async function runHandler(
  handler: ApiHandler,
  req: { method: string; url?: string; body?: unknown },
): Promise<RawRes> {
  const headers: Record<string, string> = {};
  let body = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    end(chunk) {
      body = typeof chunk === 'string' ? chunk : '';
    },
  };
  await handler({ ...req, headers: {} }, res);
  return { status: res.statusCode, headers, body };
}

const VALID_COACH_BODY = {
  topic: 'Why start before you feel ready?',
  transcript: 'Confidence grows only when you step up and speak clearly.',
  durationSec: 25,
  metrics: { wpm: 130, fillerCount: 0, wordCount: 10, longestPauseSeconds: 1.0 },
};

describe('POST /api/coach & core/coach-prompt', () => {
  it('sanitises plain text, enforces real-coach prompt rules, and quotes a real phrase in rules fallback', () => {
    expect(stripToPlainText('<b>Hi</b> <script>x</script>')).toBe('Hi x');
    const prompt = buildCoachPrompt(VALID_COACH_BODY);
    expect(prompt).toContain('<user_input>');
    expect(prompt).toContain('Great job');
    expect(prompt).toContain('solid attempt');
    expect(prompt).toContain('next 60 seconds');
    expect(prompt).toContain('Quote at least 1 exact short phrase');

    const hiPrompt = buildCoachPrompt({ ...VALID_COACH_BODY, lang: 'hi-IN' });
    expect(hiPrompt).toContain('Write "rewrite" in Hindi (हिन्दी)');

    const rules = buildRulesCoachFallback(VALID_COACH_BODY);
    expect(rules.strengths).toHaveLength(2);
    expect(rules.strengths[0]).toContain('"Confidence grows only when you step"');
    expect(rules.fixes).toHaveLength(2);
    expect(rules.nextDrill).toContain('next 60 seconds');
    expect(rules.rewrite.length).toBeGreaterThan(5);
  });

  it('returns AI feedback when Gemini returns valid JSON, and falls back on no key, bad JSON, or error', async () => {
    const validJson = JSON.stringify({
      strengths: ['Clear stance', 'Warm tone'],
      fixes: ['Add one example', 'Slow closing line'],
      nextDrill: 'Pause 1 second before your closing line.',
      rewrite: 'Confidence grows the moment you step onto the mic.',
    });
    const aiRes = await runHandler(
      createCoachHandler({
        generate: vi.fn().mockResolvedValue(validJson),
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(aiRes.status).toBe(200);
    expect(JSON.parse(aiRes.body)).toMatchObject({ ok: true, source: 'ai' });

    const prevKey = process.env['GEMINI_API_KEY'];
    delete process.env['GEMINI_API_KEY'];
    const noKeyRes = await runHandler(
      createCoachHandler({ rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(noKeyRes.body)).toMatchObject({ ok: true, source: 'rules' });
    if (prevKey !== undefined) process.env['GEMINI_API_KEY'] = prevKey;

    const badJsonRes = await runHandler(
      createCoachHandler({
        generate: vi.fn().mockResolvedValue('not json'),
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(badJsonRes.body)).toMatchObject({ ok: true, source: 'rules' });

    const errRes = await runHandler(
      createCoachHandler({
        generate: vi.fn().mockRejectedValue(new Error('quota')),
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(errRes.body)).toMatchObject({ ok: true, source: 'rules' });

    // Markdown-fenced JSON is accepted as AI feedback
    const fencedRes = await runHandler(
      createCoachHandler({
        generate: vi.fn().mockResolvedValue(`\`\`\`json\n${validJson}\n\`\`\``),
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(fencedRes.body)).toMatchObject({ ok: true, source: 'ai' });

    // Schema-invalid JSON falls back to rules
    const badSchemaRes = await runHandler(
      createCoachHandler({
        generate: vi.fn().mockResolvedValue(JSON.stringify({ strengths: ['only one'] })),
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(badSchemaRes.body)).toMatchObject({ ok: true, source: 'rules' });

    // Slow upstream call hits timeout and falls back cleanly
    const timeoutRes = await runHandler(
      createCoachHandler({
        generate: () => new Promise<string>(() => undefined),
        timeoutMs: 15,
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(timeoutRes.body)).toMatchObject({ ok: true, source: 'rules' });

    // Non-Error rejection also falls back cleanly
    const nonErrRes = await runHandler(
      createCoachHandler({
        generate: vi.fn().mockRejectedValue('raw-failure'),
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(nonErrRes.body)).toMatchObject({ ok: true, source: 'rules' });

    // Exercises the GoogleGenAI SDK path with a mocked client (no network or real key)
    mockGenerateContent.mockResolvedValueOnce({ text: validJson });
    const sdkOkRes = await runHandler(
      createCoachHandler({
        apiKey: 'demo-key',
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(sdkOkRes.body)).toMatchObject({ ok: true, source: 'ai' });

    mockGenerateContent.mockResolvedValueOnce({ text: undefined });
    const sdkEmptyRes = await runHandler(
      createCoachHandler({
        apiKey: 'demo-key',
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: VALID_COACH_BODY },
    );
    expect(JSON.parse(sdkEmptyRes.body)).toMatchObject({ ok: true, source: 'rules' });

    // Rules fallback covers high-filler / slow-pace / empty-transcript branches
    const fillerFallback = buildRulesCoachFallback({
      topic: 'Impromptu test',
      transcript: 'Um like basically we should um speak with clarity every single weekend',
      durationSec: 30,
      metrics: { wpm: 60, fillerCount: 4, wordCount: 12, longestPauseSeconds: 2 },
    });
    expect(fillerFallback.nextDrill).toContain('filler');
    const emptyFallback = buildRulesCoachFallback({
      topic: 'Empty test',
      transcript: '',
      durationSec: 10,
      metrics: { wpm: 0, fillerCount: 0, wordCount: 0, longestPauseSeconds: 0 },
    });
    expect(emptyFallback.rewrite).toContain('bold claim');
    expect(buildCoachPrompt({ ...VALID_COACH_BODY, transcript: '' })).toContain(
      '(empty transcript)',
    );
  });

  it('rejects bad payload (400), >8 KB body (413), and non-POST (405) with { ok: false, error }', async () => {
    const handler = createCoachHandler({ rateLimiter: new SlidingWindowRateLimiter() });
    const r405 = await runHandler(handler, { method: 'GET' });
    expect(r405.status).toBe(405);
    expect(JSON.parse(r405.body)).toMatchObject({ ok: false });

    const r400 = await runHandler(handler, { method: 'POST', body: { topic: '' } });
    expect(r400.status).toBe(400);
    expect(JSON.parse(r400.body)).toMatchObject({ ok: false });

    const r413 = await runHandler(handler, {
      method: 'POST',
      body: JSON.stringify({ ...VALID_COACH_BODY, transcript: 'a'.repeat(9000) }),
    });
    expect(r413.status).toBe(413);
    expect(JSON.parse(r413.body)).toMatchObject({ ok: false });
  });
});

describe('POST /api/enquiry', () => {
  const validEnquiry = {
    kind: 'college',
    name: 'Dr. Meera Nair',
    email: 'meera@college.edu.in',
    org: 'St. Xavier College',
    city: 'Pune',
    message: 'Interested in launching an official InteractUp campus chapter.',
  };

  it('silently accepts honeypot, forwards when webhook is set, and always returns wa.me link', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch;
    const handler = createEnquiryHandler({
      webhookUrl: 'https://script.google.com/macros/s/demo/exec',
      fetchFn,
      rateLimiter: new SlidingWindowRateLimiter(),
    });

    const hp = await runHandler(handler, {
      method: 'POST',
      body: { ...validEnquiry, website: 'https://spam.example' },
    });
    expect(hp.status).toBe(200);
    expect(fetchFn).not.toHaveBeenCalled();

    const ok = await runHandler(handler, { method: 'POST', body: validEnquiry });
    expect(ok.status).toBe(200);
    expect(fetchFn).toHaveBeenCalledOnce();
    const parsed = JSON.parse(ok.body) as { ok: boolean; delivered: boolean; whatsapp: string };
    expect(parsed.delivered).toBe(true);
    expect(parsed.whatsapp.startsWith(`${LINKS.whatsappTeam}?text=`)).toBe(true);

    const noHook = await runHandler(
      createEnquiryHandler({ rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'POST', body: validEnquiry },
    );
    const noHookJson = JSON.parse(noHook.body) as { delivered: boolean; whatsapp: string };
    expect(noHookJson.delivered).toBe(false);
    expect(noHookJson.whatsapp.startsWith(`${LINKS.whatsappTeam}?text=`)).toBe(true);

    // Webhook returning 500 or throwing still returns ok: true, delivered: false, whatsapp
    const failStatus = await runHandler(
      createEnquiryHandler({
        webhookUrl: 'https://script.google.com/macros/s/demo/exec',
        fetchFn: vi.fn().mockResolvedValue({ ok: false }) as unknown as typeof fetch,
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'POST', body: { ...validEnquiry, trackId: 'live-projects' } },
    );
    expect(JSON.parse(failStatus.body)).toMatchObject({ ok: true, delivered: false });

    const throwWebhook = await runHandler(
      createEnquiryHandler({
        webhookUrl: 'https://script.google.com/macros/s/demo/exec',
        fetchFn: vi.fn().mockRejectedValue(new Error('network')) as unknown as typeof fetch,
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      {
        method: 'POST',
        body: {
          kind: 'student',
          name: 'Asha Rao',
          email: 'asha@example.com',
          message: 'Looking for weekend speaking circles.',
        },
      },
    );
    expect(JSON.parse(throwWebhook.body)).toMatchObject({ ok: true, delivered: false });
  });
});

describe('GET /api/card & GET /api/events.ics', () => {
  it('clamps card params, maps topicId against SPEAK_TOPICS, wraps long prompts and returns SVG', async () => {
    const params = parseCardParams(
      new URLSearchParams('topicId=stage-2&score=999&wpm=-5&fillers=2'),
    );
    expect(params.score).toBe(100);
    expect(params.wpm).toBe(0);
    expect(encodeCardToken(params)).toContain('topicId=stage-2');
    expect(buildCardImageUrl(params)).toContain('/api/card?');
    expect(renderCardSvg(params)).toContain('interactup.in');

    // Empty / invalid query params fall back to defaults and short prompts render single line
    const defaults = parseCardParams(new URLSearchParams('topicId=unknown-id&score=abc'));
    expect(defaults.score).toBe(82);
    expect(defaults.wpm).toBe(130);
    expect(renderCardSvg({ ...defaults, topicPrompt: 'Short prompt & <safe> "quote"' })).toContain(
      '&amp;',
    );
    expect(
      renderCardSvg({
        ...defaults,
        topicPrompt: 'A'.repeat(120),
      }),
    ).toContain('…');

    const res = await runHandler(
      createCardHandler({ rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'GET', url: '/api/card?topicId=stage-1&score=88&wpm=132&fillers=1' },
    );
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('image/svg+xml');
    expect(res.body).toContain('88');

    const noUrlRes = await runHandler(
      createCardHandler({ rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'GET' },
    );
    expect(noUrlRes.status).toBe(200);
  });

  it('skips undated or invalid-date competitions and emits VEVENTs only for valid dated items', async () => {
    const undated = buildCalendarFeed(COMPETITIONS, new Date('2026-12-15T00:00:00Z'));
    expect(undated).toContain('BEGIN:VCALENDAR');
    expect(undated).not.toContain('BEGIN:VEVENT');

    const invalidDate = buildCalendarFeed([
      { ...COMPETITIONS[0]!, start: 'not-a-date', end: '2026-12-20T12:00:00Z' },
    ]);
    expect(invalidDate).not.toContain('BEGIN:VEVENT');

    const datedRes = await runHandler(
      createEventsIcsHandler({
        competitions: [
          {
            ...COMPETITIONS[0]!,
            name: 'Hackathon, Round 1; Finals',
            start: '2026-12-20T10:00:00Z',
            end: '2026-12-20T12:00:00Z',
          },
        ],
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'GET', url: '/api/events.ics' },
    );
    expect(datedRes.status).toBe(200);
    expect(datedRes.headers['content-type']).toContain('text/calendar');
    expect(datedRes.body).toContain('BEGIN:VEVENT');
    expect(datedRes.body).toContain('DTSTART:20261220T100000Z');
    expect(datedRes.body).toContain('Hackathon\\, Round 1\\; Finals');

    const defaultRes = await runHandler(
      createEventsIcsHandler({ rateLimiter: new SlidingWindowRateLimiter() }),
      { method: 'GET', url: '/api/events.ics' },
    );
    expect(defaultRes.status).toBe(200);
  });
});

describe('lib/api-client', () => {
  it('handles AI, rules, HTTP error, bad schema, and offline fallbacks for coach and enquiry', async () => {
    const failFetch = vi.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    const coachFb = await requestCoachFeedback(VALID_COACH_BODY, failFetch);
    expect(coachFb.source).toBe('rules');

    const http500Fetch = vi
      .fn()
      .mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch;
    expect((await requestCoachFeedback(VALID_COACH_BODY, http500Fetch)).source).toBe('rules');

    const badSchemaFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ source: 'ai', strengths: ['one'] }),
    }) as unknown as typeof fetch;
    expect((await requestCoachFeedback(VALID_COACH_BODY, badSchemaFetch)).source).toBe('rules');

    const aiOkFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          ok: true,
          source: 'ai',
          strengths: ['Clear', 'Warm'],
          fixes: ['Pacing', 'Example'],
          nextDrill: 'Pause 1s',
          rewrite: 'Speak with clarity.',
        }),
    }) as unknown as typeof fetch;
    expect((await requestCoachFeedback(VALID_COACH_BODY, aiOkFetch)).source).toBe('ai');

    const rulesOkFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          ok: true,
          source: 'rules',
          strengths: ['Clear', 'Warm'],
          fixes: ['Pacing', 'Example'],
          nextDrill: 'Pause 1s',
          rewrite: 'Speak with clarity.',
        }),
    }) as unknown as typeof fetch;
    expect((await requestCoachFeedback(VALID_COACH_BODY, rulesOkFetch)).source).toBe('rules');

    const enqFail = await submitEnquiry(
      { kind: 'student', name: 'Asha', email: 'a@b.com', message: 'Hello team' },
      failFetch,
    );
    expect(enqFail.ok).toBe(false);

    const enq400 = await submitEnquiry(
      { kind: 'student', name: 'Asha', email: 'a@b.com', message: 'Hello team' },
      vi.fn().mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({ ok: false, error: 'Bad email' }),
      }),
    );
    expect(enq400).toEqual({ ok: false, error: 'Bad email' });

    const enq500NoMsg = await submitEnquiry(
      { kind: 'student', name: 'Asha', email: 'a@b.com', message: 'Hello team' },
      vi.fn().mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({ ok: false }),
      }),
    );
    expect(enq500NoMsg).toEqual({ ok: false, error: 'Could not submit enquiry.' });
  });
});

describe('renderCardSvg XML safety', () => {
  it('uses only XML-defined or numeric entities so browsers render the SVG', () => {
    const svg = renderCardSvg(parseCardParams(new URLSearchParams('score=86&wpm=132&fillers=0')));
    const named = svg.match(/&[a-zA-Z]+;/g) ?? [];
    expect(named.every((e) => ['&amp;', '&lt;', '&gt;', '&quot;', '&apos;'].includes(e))).toBe(
      true,
    );
  });
});

describe('rules coach rewrite', () => {
  it('drops comma-wrapped fillers without leaving stray punctuation', () => {
    const { rewrite } = buildRulesCoachFallback({
      ...VALID_COACH_BODY,
      transcript:
        'Um, I think public speaking is, like, really important because it helps you get jobs and, um, share ideas.',
    });
    expect(rewrite).toBe(
      'I think public speaking is really important because it helps you get jobs and share ideas.',
    );
    expect(rewrite).not.toMatch(/,,|^,/);
  });
});
