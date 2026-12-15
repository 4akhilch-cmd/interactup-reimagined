/**
 * @module api/cert
 * POST `/api/cert` — signs a Speak Booth practice record `{ name, date, score, streak }`
 * using HMAC-SHA256 (`CERT_SECRET`). Never stores the user's name server-side.
 * Falls back honestly to `"PRACTICE-UNVERIFIED"` when `CERT_SECRET` is unset.
 */
import { createHmac } from 'node:crypto';
import {
  canonicalCertMessage,
  CertificatePayloadSchema,
  encodeCertToken,
  type CertApiResponse,
  type CertificatePayload,
} from '../src/core/certificate';
import { createPostHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

/** Injectable dependencies for testing `/api/cert`. */
export interface CertHandlerDeps {
  readonly secret?: string;
  readonly rateLimiter?: SlidingWindowRateLimiter;
}

/** Computes a short uppercase HMAC-SHA256 signature for a certificate payload. */
export function signCertPayload(payload: CertificatePayload, secret: string): string {
  return createHmac('sha256', secret)
    .update(canonicalCertMessage(payload))
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
}

/** Creates the `POST /api/cert` HTTP handler. */
export function createCertHandler(deps: CertHandlerDeps = {}): ApiHandler {
  return createPostHandler<CertificatePayload, CertApiResponse>({
    schema: CertificatePayloadSchema,
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: (input) => {
      const secret = deps.secret ?? process.env['CERT_SECRET'];
      const verified = Boolean(secret && secret.trim().length > 0);
      const sig = verified && secret ? signCertPayload(input, secret) : 'UNVERIFIED';
      const certId = verified ? `IU-SB-${sig.slice(0, 10)}` : 'PRACTICE-UNVERIFIED';
      const token = encodeCertToken(input, sig);
      return {
        ok: true,
        verified,
        certId,
        token,
        verifyPath: `/verify?c=${encodeURIComponent(token)}`,
      };
    },
  });
}

export default createCertHandler();
