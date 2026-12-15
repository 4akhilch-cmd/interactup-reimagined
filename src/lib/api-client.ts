/**
 * @module lib/api-client
 * The only browser module that performs network `fetch` calls. Every call has an
 * injectable `fetchFn` for unit tests and graceful offline/fallback handling.
 */
import {
  encodeCertToken,
  type CertApiResponse,
  type CertificatePayload,
} from '../core/certificate';
import {
  buildRulesCoachFallback,
  CoachFeedbackSchema,
  stripToPlainText,
  type CoachApiResponse,
  type CoachRequest,
} from '../core/coach-prompt';
import { getBundledContent, type ContentApiResponse } from '../core/content-sheet';

/** Payload sent to `POST /api/enquiry`. */
export interface EnquiryClientPayload {
  readonly kind: 'student' | 'college' | 'company' | 'founder';
  readonly name: string;
  readonly email: string;
  readonly org?: string;
  readonly city?: string;
  readonly message: string;
  readonly trackId?: string;
  readonly website?: string;
}

/** Response returned by `POST /api/enquiry` (or client fallback). */
export interface EnquiryApiResponse {
  readonly ok: boolean;
  readonly whatsapp?: string;
  readonly delivered?: boolean;
  readonly error?: string;
}

/**
 * Requests Speak Booth coaching from `POST /api/coach`, falling back seamlessly
 * to deterministic rule feedback when the endpoint is unavailable.
 */
export async function requestCoachFeedback(
  input: CoachRequest,
  fetchFn: typeof fetch = fetch,
): Promise<CoachApiResponse> {
  const cleanPayload: CoachRequest = {
    ...input,
    topic: stripToPlainText(input.topic, 300),
    transcript: stripToPlainText(input.transcript),
  };
  try {
    const res = await fetchFn('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cleanPayload),
    });
    if (!res.ok) {
      return { ok: true, source: 'rules', ...buildRulesCoachFallback(cleanPayload) };
    }
    const json = (await res.json()) as { source?: string };
    const checked = CoachFeedbackSchema.safeParse(json);
    if (!checked.success) {
      return { ok: true, source: 'rules', ...buildRulesCoachFallback(cleanPayload) };
    }
    const source = json.source === 'ai' ? 'ai' : 'rules';
    return { ok: true, source, ...checked.data };
  } catch {
    return { ok: true, source: 'rules', ...buildRulesCoachFallback(cleanPayload) };
  }
}

/**
 * Submits a unified audience enquiry to `POST /api/enquiry`.
 */
export async function submitEnquiry(
  payload: EnquiryClientPayload,
  fetchFn: typeof fetch = fetch,
): Promise<EnquiryApiResponse> {
  try {
    const res = await fetchFn('/api/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as EnquiryApiResponse;
    if (!res.ok) {
      return { ok: false, error: json.error ?? 'Could not submit enquiry.' };
    }
    return json;
  } catch {
    return { ok: false, error: 'Network unavailable — send on WhatsApp to finish.' };
  }
}

/**
 * Fetches live Google-Sheet-backed content from `GET /api/content`, falling back
 * to bundled content on any network or parse failure.
 */
export async function fetchLiveContent(fetchFn: typeof fetch = fetch): Promise<ContentApiResponse> {
  try {
    const res = await fetchFn('/api/content', { method: 'GET' });
    if (!res.ok) return getBundledContent();
    const json = (await res.json()) as Partial<ContentApiResponse>;
    if (json.ok !== true || !Array.isArray(json.competitions)) return getBundledContent();
    return json as ContentApiResponse;
  } catch {
    return getBundledContent();
  }
}

/**
 * Requests an HMAC-signed practice certificate from `POST /api/cert`, falling back
 * to a client-encoded unverified practice record when offline.
 */
export async function requestPracticeCertificate(
  payload: CertificatePayload,
  fetchFn: typeof fetch = fetch,
): Promise<CertApiResponse> {
  const localFallback = (): CertApiResponse => {
    const token = encodeCertToken(payload, 'UNVERIFIED');
    return {
      ok: true,
      verified: false,
      certId: 'PRACTICE-UNVERIFIED',
      token,
      verifyPath: `/verify?c=${encodeURIComponent(token)}`,
    };
  };
  try {
    const res = await fetchFn('/api/cert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return localFallback();
    const json = (await res.json()) as Partial<CertApiResponse>;
    if (json.ok !== true || !json.verifyPath) return localFallback();
    return json as CertApiResponse;
  } catch {
    return localFallback();
  }
}
