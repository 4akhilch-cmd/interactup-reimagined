/**
 * @module api/health
 * GET `/api/health` — liveness + boolean-only integration readiness checks for
 * `/ops.html` (never exposes env var values or secrets).
 */
import { createGetHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

/** Boolean-only integration readiness flags (never raw values). */
export interface HealthChecks {
  readonly contentSheet: boolean;
  readonly enquiryWebhook: boolean;
  readonly geminiCoach: boolean;
  readonly certSecret: boolean;
}

/** Response payload for `/api/health`. */
export interface HealthResponse {
  readonly ok: true;
  readonly checks: HealthChecks;
  readonly deployedAt: string;
}

/** Injectable dependencies for testing `/api/health`. */
export interface HealthHandlerDeps {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly rateLimiter?: SlidingWindowRateLimiter;
}

function isSet(env: Readonly<Record<string, string | undefined>>, key: string): boolean {
  const val = env[key];
  return typeof val === 'string' && val.trim().length > 0;
}

/** Creates the `/api/health` HTTP handler. */
export function createHealthHandler(deps: HealthHandlerDeps = {}): ApiHandler {
  return createGetHandler<HealthResponse>({
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: () => {
      const env = deps.env ?? process.env;
      return {
        ok: true,
        checks: {
          contentSheet: isSet(env, 'CONTENT_SHEET_CSV_URL'),
          enquiryWebhook: isSet(env, 'ENQUIRY_WEBHOOK_URL'),
          geminiCoach: isSet(env, 'GEMINI_API_KEY'),
          certSecret: isSet(env, 'CERT_SECRET'),
        },
        deployedAt: env['VERCEL_GIT_COMMIT_SHA']
          ? `deploy-${env['VERCEL_GIT_COMMIT_SHA'].slice(0, 7)}`
          : new Date().toISOString(),
      };
    },
  });
}

export default createHealthHandler();
