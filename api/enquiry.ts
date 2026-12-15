/**
 * @module api/enquiry
 * POST `/api/enquiry` — unified 4-audience inbox with Zod validation, honeypot
 * spam guard, optional Google Apps Script webhook forwarding, and guaranteed
 * WhatsApp fallback URL so the site works with zero env vars.
 */
import {
  buildEnquiryWhatsAppUrl,
  EnquiryRequestSchema,
  type EnquiryRequest,
  type EnquiryResponse,
} from '../src/core/enquiry';
import { LINKS } from '../src/content/links';
import { createPostHandler, type ApiHandler } from '../src/lib/http';
import type { SlidingWindowRateLimiter } from '../src/lib/ratelimit';

/** Injectable dependencies for testing `/api/enquiry`. */
export interface EnquiryHandlerDeps {
  readonly webhookUrl?: string;
  readonly fetchFn?: typeof fetch;
  readonly rateLimiter?: SlidingWindowRateLimiter;
  readonly now?: () => string;
}

function trimUserAgent(raw: string | string[] | undefined): string {
  const val = Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '');
  return val.replace(/\s+/g, ' ').trim().slice(0, 160);
}

async function forwardToWebhook(
  webhookUrl: string,
  input: EnquiryRequest,
  fetchFn: typeof fetch,
  meta: { readonly submittedAt: string; readonly userAgent: string },
): Promise<boolean> {
  try {
    const res = await fetchFn(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        submittedAt: meta.submittedAt,
        kind: input.kind,
        name: input.name,
        email: input.email,
        org: input.org ?? '',
        city: input.city ?? '',
        trackId: input.trackId ?? '',
        message: input.message,
        userAgent: meta.userAgent,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Creates the `POST /api/enquiry` HTTP handler. */
export function createEnquiryHandler(deps: EnquiryHandlerDeps = {}): ApiHandler {
  return createPostHandler<EnquiryRequest, EnquiryResponse>({
    schema: EnquiryRequestSchema,
    ...(deps.rateLimiter ? { rateLimiter: deps.rateLimiter } : {}),
    handler: async (input, req) => {
      if (input.website && input.website.trim().length > 0) {
        return { ok: true, delivered: false, whatsapp: LINKS.whatsappTeam };
      }
      const whatsapp = buildEnquiryWhatsAppUrl(input);
      const webhookUrl = deps.webhookUrl ?? process.env['ENQUIRY_WEBHOOK_URL'];
      if (!webhookUrl) {
        return { ok: true, delivered: false, whatsapp };
      }
      const submittedAt = (deps.now ?? (() => new Date().toISOString()))();
      const userAgent = trimUserAgent(req.headers['user-agent']);
      const delivered = await forwardToWebhook(webhookUrl, input, deps.fetchFn ?? fetch, {
        submittedAt,
        userAgent,
      });
      return { ok: true, delivered, whatsapp };
    },
  });
}

export default createEnquiryHandler();
