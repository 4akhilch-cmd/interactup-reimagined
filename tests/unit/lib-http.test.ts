import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  API_SECURITY_HEADERS,
  createGetHandler,
  createPostHandler,
  createTextGetHandler,
  readRawBody,
  type ApiRequest,
  type ApiResponse,
} from '../../src/lib/http';
import { SlidingWindowRateLimiter } from '../../src/lib/ratelimit';

interface RecordedResponse {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}

function makeMockRes(): { res: ApiResponse; read: () => RecordedResponse } {
  const headers: Record<string, string> = {};
  let raw = '';
  const res: ApiResponse = {
    statusCode: 200,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    end(chunk) {
      raw = typeof chunk === 'string' ? chunk : chunk ? Buffer.from(chunk).toString('utf8') : '';
    },
  };
  return {
    res,
    read: () => ({
      status: res.statusCode,
      headers,
      body: raw ? (JSON.parse(raw) as unknown) : null,
    }),
  };
}

describe('lib/http createGetHandler', () => {
  it('handles 405, 200 with security headers, 429 rate limit, and safe 500', async () => {
    const okHandler = createGetHandler({
      handler: () => ({ ok: true }),
      rateLimiter: new SlidingWindowRateLimiter({ maxRequests: 1, windowMs: 60_000 }),
    });

    const r405 = makeMockRes();
    await okHandler({ method: 'POST', headers: {} }, r405.res);
    expect(r405.read().status).toBe(405);
    expect(r405.read().headers['allow']).toBe('GET');

    const r200 = makeMockRes();
    await okHandler({ method: 'GET', headers: {} }, r200.res);
    expect(r200.read().status).toBe(200);
    expect(r200.read().body).toEqual({ ok: true });
    for (const [k, v] of Object.entries(API_SECURITY_HEADERS)) {
      expect(r200.read().headers[k.toLowerCase()]).toBe(v);
    }

    const r429 = makeMockRes();
    await okHandler({ method: 'GET', headers: {} }, r429.res);
    expect(r429.read().status).toBe(429);
    expect(Number(r429.read().headers['retry-after'])).toBeGreaterThanOrEqual(1);

    const errHandler = createGetHandler({
      handler: () => {
        throw new Error('SECRET_GET_ERROR');
      },
    });
    const r500 = makeMockRes();
    await errHandler({ method: 'GET', headers: {} }, r500.res);
    expect(r500.read().status).toBe(500);
    expect(JSON.stringify(r500.read().body)).not.toContain('SECRET_GET_ERROR');
  });

  it('reads Buffer, string, and async-stream bodies, rejects invalid JSON/oversize, and handles text GET', async () => {
    const bufReq: ApiRequest = { method: 'POST', headers: {}, body: Buffer.from('{"a":1}') };
    expect(await readRawBody(bufReq)).toBe('{"a":1}');

    const streamReq: ApiRequest = {
      method: 'POST',
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield await Promise.resolve('hello ');
        yield Buffer.from('world');
      },
    };
    expect(await readRawBody(streamReq)).toBe('hello world');

    const hugeStreamReq: ApiRequest = {
      method: 'POST',
      headers: {},
      async *[Symbol.asyncIterator]() {
        yield await Promise.resolve(Buffer.alloc(64, 'x'));
      },
    };
    await expect(readRawBody(hugeStreamReq, 16)).rejects.toThrow('Request body too large');

    const emptyReq: ApiRequest = { method: 'POST', headers: {} };
    expect(await readRawBody(emptyReq)).toBe('');

    const postHandler = createPostHandler({
      schema: z.object({ ok: z.boolean() }),
      handler: (input) => input,
      rateLimiter: new SlidingWindowRateLimiter({ maxRequests: 10, windowMs: 60_000 }),
    });
    const badJson = makeMockRes();
    await postHandler({ method: 'POST', headers: {}, body: '{bad' }, badJson.res);
    expect(badJson.read().status).toBe(400);

    const textHandler = createTextGetHandler({
      contentType: 'text/plain',
      handler: () => 'ok',
    });
    const textRes = makeMockRes();
    await textHandler({ method: 'GET', headers: {} }, textRes.res);
    expect(textRes.res.statusCode).toBe(200);
  });
});
