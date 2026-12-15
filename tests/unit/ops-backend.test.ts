import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createContentHandler } from '../../api/content';
import { createEnquiryHandler } from '../../api/enquiry';
import { createHealthHandler } from '../../api/health';
import type { ApiHandler, ApiResponse } from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

async function invoke(
  handler: ApiHandler,
  req: { method: string; url?: string; body?: unknown; headers?: Record<string, string> },
): Promise<{ status: number; json: unknown }> {
  let body = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader: () => undefined,
    end(chunk) {
      body = typeof chunk === 'string' ? chunk : '';
    },
  };
  await handler({ headers: {}, ...req }, res);
  return { status: res.statusCode, json: JSON.parse(body) as unknown };
}

function inputToUrl(input: string | URL | Request): string {
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.toString() : input.url;
}

describe('Ops backend: ops/google-apps-script.gs contract with /api/enquiry, /api/content & /api/health', () => {
  it('ships ops/google-apps-script.gs with doPost (Enquiries + {ok:true}) and doGet (Content CSV)', () => {
    const gs = readFileSync(path.join(process.cwd(), 'ops', 'google-apps-script.gs'), 'utf8');
    expect(gs).toContain('function doPost(e)');
    expect(gs).toContain("'Enquiries'");
    expect(gs).toContain('ok: true');
    expect(gs).toContain('function doGet(e)');
    expect(gs).toContain("'Content'");
  });

  it('forwards enquiry fields and trimmed userAgent to ENQUIRY_WEBHOOK_URL and returns delivered: true', async () => {
    const received: { url: string; body: Record<string, unknown> }[] = [];
    const stubFetch: typeof fetch = (input, init) => {
      const rawBody = typeof init?.body === 'string' ? init.body : '{}';
      received.push({
        url: inputToUrl(input),
        body: JSON.parse(rawBody) as Record<string, unknown>,
      });
      return Promise.resolve(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    };

    const res = await invoke(
      createEnquiryHandler({
        webhookUrl: 'https://script.google.com/macros/s/demo/exec',
        fetchFn: stubFetch,
        now: () => '2026-12-15T12:00:00.000Z',
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      {
        method: 'POST',
        headers: { 'user-agent': '  Mozilla/5.0   InteractUpTest/1.0  ' },
        body: {
          kind: 'college',
          name: 'Dr. Meera Nair',
          email: 'meera@college.edu.in',
          org: "St. Xavier's College",
          city: 'Pune',
          message: 'Interested in launching an official InteractUp chapter.',
        },
      },
    );

    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ ok: true, delivered: true });
    expect(received).toHaveLength(1);
    expect(received[0]?.body).toMatchObject({
      submittedAt: '2026-12-15T12:00:00.000Z',
      kind: 'college',
      name: 'Dr. Meera Nair',
      userAgent: 'Mozilla/5.0 InteractUpTest/1.0',
    });
  });

  it('parses CSV returned by stubbed Apps Script doGet via /api/content and reports health booleans', async () => {
    const compCsv = [
      'name,tag,summary,href,start,end',
      'National Debate Cup,Debate,"Open parliamentary debate, pan-India.",https://unstop.com/debate,2026-12-22T10:00:00Z,2026-12-22T12:00:00Z',
    ].join('\r\n');
    const annCsv =
      'id,title,detail,href,date\r\na1,Fluency Batch,Saturday open cohort,https://interactup.in,2026-12-15';
    const evtCsv =
      'id,title,date,end,city,href\r\ne1,Delhi Open Mic,2026-12-26T11:00:00Z,2026-12-26T13:00:00Z,Delhi NCR,https://interactup.in';

    const stubFetch: typeof fetch = (input) => {
      const url = inputToUrl(input);
      if (url.includes('sheet=competitions')) {
        return Promise.resolve(new Response(compCsv, { status: 200 }));
      }
      if (url.includes('sheet=announcements')) {
        return Promise.resolve(new Response(annCsv, { status: 200 }));
      }
      return Promise.resolve(new Response(evtCsv, { status: 200 }));
    };

    const contentRes = await invoke(
      createContentHandler({
        sheetBaseUrl: 'https://script.google.com/macros/s/demo/exec',
        fetchFn: stubFetch,
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'GET', url: '/api/content' },
    );
    expect(contentRes.status).toBe(200);
    expect(contentRes.json).toMatchObject({
      ok: true,
      source: 'sheet',
      competitions: [{ name: 'National Debate Cup', start: '2026-12-22T10:00:00Z' }],
      announcements: [{ id: 'a1', title: 'Fluency Batch' }],
      events: [{ id: 'e1', title: 'Delhi Open Mic', end: '2026-12-26T13:00:00Z' }],
    });

    const healthRes = await invoke(
      createHealthHandler({
        env: {
          CONTENT_SHEET_CSV_URL: 'https://script.google.com/macros/s/demo/exec',
          ENQUIRY_WEBHOOK_URL: 'https://script.google.com/macros/s/demo/exec',
        },
        rateLimiter: new SlidingWindowRateLimiter(),
      }),
      { method: 'GET', url: '/api/health' },
    );
    expect(healthRes.json).toMatchObject({
      ok: true,
      checks: {
        contentSheet: true,
        enquiryWebhook: true,
        geminiCoach: false,
        certSecret: false,
      },
    });
  });
});
