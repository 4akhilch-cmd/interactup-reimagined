/**
 * @module api/verify
 * GET `/verify?c=...` (rewritten to `/api/verify`) — recomputes the HMAC-SHA256
 * signature on a Speak Booth practice record and renders an A4 landscape
 * InteractUp Editorial verification page (`Valid`, `Unverified`, or `Invalid`).
 */
import { timingSafeEqual } from 'node:crypto';
import { decodeCertToken, renderVerifyHtml } from '../src/core/certificate';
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

function verifyTokenHtml(rawToken: string | null, secret: string | undefined): string {
  if (!rawToken) return renderVerifyHtml('unknown', null, 'UNKNOWN');
  const decoded = decodeCertToken(rawToken);
  if (!decoded) return renderVerifyHtml('tampered', null, 'TAMPERED');
  if (!secret?.trim()) {
    if (decoded.sig === 'UNVERIFIED') {
      return renderVerifyHtml('unknown', decoded.payload, 'PRACTICE-UNVERIFIED');
    }
    return renderVerifyHtml('tampered', null, 'TAMPERED');
  }
  const expected = signCertPayload(decoded.payload, secret);
  if (safeEqualHex(decoded.sig, expected)) {
    return renderVerifyHtml('valid', decoded.payload, `IU-SB-${expected.slice(0, 10)}`);
  }
  return renderVerifyHtml('tampered', null, 'TAMPERED');
}

/** Creates the `GET /verify` (`/api/verify`) HTML verification handler. */
export function createVerifyHandler(deps: VerifyHandlerDeps = {}): ApiHandler {
  return createTextGetHandler({
    contentType: 'text/html; charset=utf-8',
    headers: { 'Cache-Control': 'no-store' },
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: (req) => {
      const parsed = new URL(req.url ?? '/verify', 'https://interactup-woad.vercel.app');
      return verifyTokenHtml(
        parsed.searchParams.get('c'),
        deps.secret ?? process.env['CERT_SECRET'],
      );
    },
  });
}

export default createVerifyHandler();
