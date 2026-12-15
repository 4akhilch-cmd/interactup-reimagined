/**
 * @module api/verify
 * GET `/verify?c=...` (rewritten to `/api/verify`) — recomputes the HMAC-SHA256
 * signature on a Speak Booth practice record and renders an A4 landscape
 * Paper + Poster verification page (`Valid`, `Unverified`, or `Invalid`).
 */
import { timingSafeEqual } from 'node:crypto';
import { decodeCertToken, renderVerifyHtml, type VerifyVerdict } from '../src/core/certificate';
import { createTextGetHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';
import { signCertPayload } from './cert';

/** Injectable dependencies for testing `/api/verify`. */
export interface VerifyHandlerDeps {
  readonly secret?: string;
  readonly rateLimiter?: SlidingWindowRateLimiter;
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

/** Creates the `GET /verify` (`/api/verify`) HTML verification handler. */
export function createVerifyHandler(deps: VerifyHandlerDeps = {}): ApiHandler {
  return createTextGetHandler({
    contentType: 'text/html; charset=utf-8',
    headers: { 'Cache-Control': 'no-store' },
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: (req) => {
      const parsed = new URL(req.url ?? '/verify', 'https://interactup-woad.vercel.app');
      const decoded = decodeCertToken(parsed.searchParams.get('c'));
      if (!decoded) return renderVerifyHtml('invalid', null, 'INVALID');

      const secret = deps.secret ?? process.env['CERT_SECRET'];
      if (!secret?.trim()) {
        const verdict: VerifyVerdict = decoded.sig === 'UNVERIFIED' ? 'unverified' : 'invalid';
        return renderVerifyHtml(verdict, decoded.payload, 'PRACTICE-UNVERIFIED');
      }
      const expected = signCertPayload(decoded.payload, secret);
      const ok = safeEqualHex(decoded.sig, expected);
      const certId = ok ? `IU-SB-${expected.slice(0, 10)}` : 'INVALID';
      return renderVerifyHtml(ok ? 'valid' : 'invalid', decoded.payload, certId);
    },
  });
}

export default createVerifyHandler();
