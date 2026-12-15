/**
 * @module api/health
 * GET `/api/health` — liveness endpoint checked by the deployment verification script.
 */
import { createGetHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

/** Response payload for `/api/health`. */
export interface HealthResponse {
  readonly ok: true;
}

/** Injectable dependencies for testing `/api/health`. */
export interface HealthHandlerDeps {
  readonly rateLimiter?: SlidingWindowRateLimiter;
}

/** Creates the `/api/health` HTTP handler. */
export function createHealthHandler(deps: HealthHandlerDeps = {}): ApiHandler {
  return createGetHandler<HealthResponse>({
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: () => ({ ok: true }),
  });
}

export default createHealthHandler();
