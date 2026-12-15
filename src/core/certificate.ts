/**
 * @module core/certificate
 * Pure schemas, base64url token codec, official LinkedIn Add-to-Profile URL builder,
 * and Paper + Poster A4-landscape HTML verifier for Speak Booth practice certificates.
 */
import { z } from 'zod';

/** Strict payload for a Speak Booth practice certificate (never stored server-side). */
export const CertificatePayloadSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name for the Practice Scorecard.').max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.'),
  score: z.number().int().min(0).max(100),
  streak: z.number().int().min(0).max(365),
  week: z.number().int().min(1).max(53).optional(),
});

/** Validated Practice Scorecard payload. */
export type CertificatePayload = z.infer<typeof CertificatePayloadSchema>;

/** Verification verdict rendered on `/verify?c=...`. */
export type VerifyVerdict = 'valid' | 'tampered' | 'unknown';

/** Response returned by `POST /api/cert`. */
export interface CertApiResponse {
  readonly ok: true;
  readonly verified: boolean;
  readonly certId: string;
  readonly token: string;
  readonly verifyPath: string;
}

/** Deterministic canonical string signed by HMAC-SHA256. */
export function canonicalCertMessage(p: CertificatePayload): string {
  return JSON.stringify({
    name: p.name.trim(),
    date: p.date,
    score: p.score,
    streak: p.streak,
    ...(p.week !== undefined ? { week: p.week } : {}),
  });
}

/** Encodes payload + optional hex signature into a URL-safe base64url token. */
export function encodeCertToken(payload: CertificatePayload, sig: string): string {
  const json = JSON.stringify({ p: payload, s: sig });
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(json, 'utf8').toString('base64url');
  }
  return btoa(json).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Decodes a `/verify?c=...` token into `{ payload, sig }` or `null` if malformed. */
export function decodeCertToken(
  token: string | null | undefined,
): { readonly payload: CertificatePayload; readonly sig: string } | null {
  if (!token || token.length > 1024) return null;
  try {
    const raw =
      typeof Buffer !== 'undefined'
        ? Buffer.from(token, 'base64url').toString('utf8')
        : atob(token.replaceAll('-', '+').replaceAll('_', '/'));
    const parsed = JSON.parse(raw) as { p?: unknown; s?: unknown };
    const checked = CertificatePayloadSchema.safeParse(parsed.p);
    if (!checked.success || typeof parsed.s !== 'string') return null;
    return { payload: checked.data, sig: parsed.s };
  } catch {
    return null;
  }
}

/** Builds LinkedIn's official Add-to-Profile certification URL for a practice record. */
export function buildLinkedInCertUrl(
  payload: CertificatePayload,
  certId: string,
  verifyUrl: string,
): string {
  const [year = '2026', month = '12'] = payload.date.split('-');
  const weekSuffix = payload.week ? ` (Week ${String(payload.week)} stage)` : '';
  const title =
    payload.streak >= 3
      ? `InteractUp Speak Booth — ${String(payload.streak)}-Day Practice Scorecard${weekSuffix}`
      : `InteractUp Speak Booth — Practice Scorecard${weekSuffix}`;
  const qs = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: title,
    organizationName: 'InteractUp',
    issueYear: year,
    issueMonth: String(Number(month)),
    certUrl: verifyUrl,
    certId,
  });
  return `https://www.linkedin.com/profile/add?${qs.toString()}`;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function verdictMeta(verdict: VerifyVerdict): { readonly badge: string; readonly cls: string } {
  if (verdict === 'valid') return { badge: 'Valid · Verified Practice Scorecard', cls: 'vc-valid' };
  if (verdict === 'unknown') {
    return { badge: 'Unknown · Practice Scorecard (unverified)', cls: 'vc-unverified' };
  }
  return { badge: 'Tampered · Signature Mismatch', cls: 'vc-invalid' };
}

/** Honest disclaimer line shown on every Practice Scorecard and `/verify` page. */
export const SCORECARD_DISCLAIMER =
  'A verified record of a Speak Booth practice round — not an InteractUp award.';

/** Renders the CSP-safe Paper + Poster A4 landscape Practice Scorecard & verification page. */
export function renderVerifyHtml(
  verdict: VerifyVerdict,
  payload: CertificatePayload | null,
  certId: string,
): string {
  const meta = verdictMeta(verdict);
  const weekLine = payload?.week ? ` · Week ${String(payload.week)} stage` : '';
  const rejectedTitle =
    verdict === 'tampered' ? 'Tampered Practice Scorecard link' : 'Unknown Practice Scorecard link';
  const body =
    payload && verdict !== 'tampered'
      ? [
          `<p class="vc-kicker">InteractUp Speak Booth${weekLine} · Practice Scorecard</p>`,
          `<h1 class="vc-name">${escapeHtml(payload.name)}</h1>`,
          `<p class="vc-stat">Best score: <strong>${String(payload.score)}/100</strong> · Streak: <strong>${String(payload.streak)} days</strong> · Recorded: <strong>${escapeHtml(payload.date)}</strong></p>`,
          `<p class="vc-id">Scorecard ID: <code>${escapeHtml(certId)}</code></p>`,
          `<p class="vc-honest">${SCORECARD_DISCLAIMER}</p>`,
        ].join('')
      : `<h1 class="vc-name">${rejectedTitle}</h1><p class="vc-honest">This verification token is missing, malformed, or tampered with. ${SCORECARD_DISCLAIMER}</p>`;

  return [
    '<!doctype html><html lang="en"><head><meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<meta name="robots" content="noindex,nofollow" />',
    '<title>InteractUp Speak Booth — Verify Practice Scorecard</title>',
    '<link rel="stylesheet" href="/verify.css" /></head><body>',
    '<main class="vc-sheet">',
    `<p class="vc-badge ${meta.cls}">${escapeHtml(meta.badge)}</p>`,
    body,
    '<p class="vc-actions"><a class="vc-btn" href="/">Back to InteractUp</a></p>',
    '</main></body></html>',
  ].join('');
}
