/**
 * @module lib/http
 * Shared HTTP utilities for Vercel serverless functions and Vite dev middleware:
 * method guards, 8 KB POST body cap (413), Zod validation (400), per-IP rate
 * limiting (429), security headers, and uniform `{ ok: false, error }` errors.
 */
import type { z } from 'zod';
import { extractClientIp, SlidingWindowRateLimiter } from './ratelimit';

/** Default maximum POST body size in bytes (8 KB). */
export const MAX_POST_BODY_BYTES = 8 * 1024;

/** Minimal HTTP request surface compatible with Node IncomingMessage and VercelRequest. */
export interface ApiRequest {
  readonly method?: string;
  readonly url?: string;
  readonly headers: Readonly<Record<string, string | string[] | undefined>>;
  readonly socket?: { readonly remoteAddress?: string };
  readonly body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<Buffer | Uint8Array | string>;
}

/** Minimal HTTP response surface compatible with Node ServerResponse and VercelResponse. */
export interface ApiResponse {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(chunk?: string | Uint8Array): unknown;
}

/** Signature of every Vercel / Vite dev API handler. */
export type ApiHandler = (req: ApiRequest, res: ApiResponse) => Promise<void>;

/** Options for {@link createGetHandler}. */
export interface GetHandlerOptions<TRes> {
  readonly handler: (req: ApiRequest) => TRes | Promise<TRes>;
  readonly rateLimiter?: SlidingWindowRateLimiter;
}

/** Options for {@link createPostHandler}. */
export interface PostHandlerOptions<TReq, TRes> {
  readonly schema: z.ZodType<TReq>;
  readonly handler: (input: TReq, req: ApiRequest) => TRes | Promise<TRes>;
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly maxBodyBytes?: number;
}

/** Error thrown when a request body exceeds `maxBodyBytes`. */
export class BodyTooLargeError extends Error {
  /** Creates a 413 body-too-large error. */
  constructor() {
    super('Request body too large');
    this.name = 'BodyTooLargeError';
  }
}

/** Security headers attached to every API response. */
export const API_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
};

/** Writes a JSON response with security headers and no stack traces. */
export function sendJson(
  res: ApiResponse,
  status: number,
  body: unknown,
  extraHeaders?: Readonly<Record<string, string>>,
): void {
  res.statusCode = status;
  for (const [key, value] of Object.entries(API_SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      res.setHeader(key, value);
    }
  }
  res.end(JSON.stringify(body));
}

/** Guards a GET-only endpoint with 405 method check and per-IP rate limiting. */
export function guardGetRequest(
  req: ApiRequest,
  res: ApiResponse,
  limiter: SlidingWindowRateLimiter,
): boolean {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' }, { Allow: 'GET' });
    return false;
  }
  return enforceRateLimit(req, res, limiter);
}

/** Checks per-IP rate limit and responds 429 if exceeded; returns true when allowed. */
export function enforceRateLimit(
  req: ApiRequest,
  res: ApiResponse,
  limiter: SlidingWindowRateLimiter,
): boolean {
  const ip = extractClientIp(req.headers, req.socket?.remoteAddress);
  const verdict = limiter.check(ip);
  if (verdict.allowed) return true;
  const retryAfter = String(Math.max(1, Math.ceil(verdict.resetMs / 1000)));
  sendJson(
    res,
    429,
    { ok: false, error: 'Too many requests. Please wait a minute and try again.' },
    { 'Retry-After': retryAfter },
  );
  return false;
}

function preParsedToString(body: unknown): string {
  if (typeof body === 'string') return body;
  if (Buffer.isBuffer(body)) return body.toString('utf8');
  return JSON.stringify(body);
}

/** Reads and byte-caps the request body from a pre-parsed object or async stream. */
export async function readRawBody(
  req: ApiRequest,
  maxBytes: number = MAX_POST_BODY_BYTES,
): Promise<string> {
  if (req.body !== undefined && req.body !== null) {
    const raw = preParsedToString(req.body);
    if (Buffer.byteLength(raw, 'utf8') > maxBytes) throw new BodyTooLargeError();
    return raw;
  }
  if (!req[Symbol.asyncIterator]) return '';
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req as AsyncIterable<Buffer | Uint8Array | string>) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : Buffer.from(chunk);
    total += buf.byteLength;
    if (total > maxBytes) throw new BodyTooLargeError();
    chunks.push(buf);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function parsePostPayload<TReq>(
  req: ApiRequest,
  res: ApiResponse,
  schema: z.ZodType<TReq>,
  maxBytes: number,
): Promise<TReq | null> {
  let raw: string;
  try {
    raw = await readRawBody(req, maxBytes);
  } catch (err: unknown) {
    if (err instanceof BodyTooLargeError) {
      sendJson(res, 413, { ok: false, error: 'Request body exceeds 8 KB limit.' });
      return null;
    }
    throw err;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    sendJson(res, 400, { ok: false, error: 'Invalid JSON body.' });
    return null;
  }
  const checked = schema.safeParse(parsed);
  if (!checked.success) {
    sendJson(res, 400, { ok: false, error: 'Invalid request payload.' });
    return null;
  }
  return checked.data;
}

const ERR_METHOD_NOT_ALLOWED = 'Method not allowed.';
const ERR_INTERNAL = 'Internal server error.';

/** Enforces HTTP method and per-IP rate limit; returns false when already responded. */
function guardRequest(
  req: ApiRequest,
  res: ApiResponse,
  method: 'GET' | 'POST',
  limiter: SlidingWindowRateLimiter,
): boolean {
  if (req.method !== method) {
    sendJson(res, 405, { ok: false, error: ERR_METHOD_NOT_ALLOWED }, { Allow: method });
    return false;
  }
  return enforceRateLimit(req, res, limiter);
}

function wrapHandler(
  method: 'GET' | 'POST',
  limiter: SlidingWindowRateLimiter | undefined,
  run: (req: ApiRequest, res: ApiResponse) => Promise<void>,
): ApiHandler {
  const activeLimiter = limiter ?? new SlidingWindowRateLimiter();
  return async (req: ApiRequest, res: ApiResponse): Promise<void> => {
    if (!guardRequest(req, res, method, activeLimiter)) return;
    try {
      await run(req, res);
    } catch {
      sendJson(res, 500, { ok: false, error: ERR_INTERNAL });
    }
  };
}

/** Wraps a GET endpoint with method guard, rate limit and safe 500 handling. */
export function createGetHandler<TRes>(options: GetHandlerOptions<TRes>): ApiHandler {
  return wrapHandler('GET', options.rateLimiter, async (req, res) => {
    sendJson(res, 200, await options.handler(req));
  });
}

/** Options for {@link createTextGetHandler}. */
export interface TextGetHandlerOptions {
  readonly contentType: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly handler: (req: ApiRequest) => string | Promise<string>;
}

/** Wraps a GET endpoint returning non-JSON text (SVG, iCalendar) with method guard and rate limit. */
export function createTextGetHandler(options: TextGetHandlerOptions): ApiHandler {
  return wrapHandler('GET', options.rateLimiter, async (req, res) => {
    const body = await options.handler(req);
    res.statusCode = 200;
    res.setHeader('Content-Type', options.contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (options.headers) {
      for (const [k, v] of Object.entries(options.headers)) res.setHeader(k, v);
    }
    res.end(body);
  });
}

/** Wraps a POST endpoint with method guard, rate limit, 8 KB body cap, Zod validation and safe 500. */
export function createPostHandler<TReq, TRes>(options: PostHandlerOptions<TReq, TRes>): ApiHandler {
  const maxBytes = options.maxBodyBytes ?? MAX_POST_BODY_BYTES;
  return wrapHandler('POST', options.rateLimiter, async (req, res) => {
    const input = await parsePostPayload(req, res, options.schema, maxBytes);
    if (input === null) return;
    sendJson(res, 200, await options.handler(input, req));
  });
}
