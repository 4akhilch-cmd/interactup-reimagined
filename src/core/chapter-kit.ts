/**
 * @module core/chapter-kit
 * Pure helpers for the Campus Chapter Starter Kit (`/chapter-kit.html`):
 * URL param parsing, WhatsApp invite builder, and deterministic QR matrix
 * encoding via `qrcode-generator` targeting `LINKS.memberSignupForm`.
 */
import qrcode from 'qrcode-generator';
import { MEMBER_BENEFITS, TAGLINE } from '../content/impact';
import { LINKS } from '../content/links';

/** Parameters for a printable Campus Chapter Starter Kit poster. */
export interface ChapterKitParams {
  readonly college: string;
  readonly city: string;
  readonly lead: string;
}

const MAX_LEN = 80;

function cleanParam(raw: string | null, fallback: string): string {
  const trimmed = (raw ?? '').trim().slice(0, MAX_LEN);
  return trimmed.length > 0 ? trimmed : fallback;
}

/** Parses `?college=…&city=…&lead=…` query parameters with honest defaults. */
export function parseChapterKitParams(search: string): ChapterKitParams {
  const sp = new URLSearchParams(search);
  return {
    college: cleanParam(sp.get('college'), 'Your College Name'),
    city: cleanParam(sp.get('city'), 'India'),
    lead: cleanParam(sp.get('lead'), 'Campus Chapter Lead'),
  };
}

/** Builds a relative `/chapter-kit.html?...` URL from form values (nothing stored). */
export function buildChapterKitUrl(params: ChapterKitParams): string {
  const sp = new URLSearchParams();
  if (params.college.trim()) sp.set('college', params.college.trim().slice(0, MAX_LEN));
  if (params.city.trim()) sp.set('city', params.city.trim().slice(0, MAX_LEN));
  if (params.lead.trim()) sp.set('lead', params.lead.trim().slice(0, MAX_LEN));
  const qs = sp.toString();
  return qs ? `/chapter-kit.html?${qs}` : '/chapter-kit.html';
}

/** Returns the first 4 real InteractUp member benefits for the A4 poster. */
export function getPosterBenefits(): readonly string[] {
  return MEMBER_BENEFITS.slice(0, 4).map((b) => b.text);
}

/** Builds a copyable WhatsApp invite message pointing to `LINKS.memberSignupForm`. */
export function buildChapterWhatsAppInvite(params: ChapterKitParams): string {
  return [
    `InteractUp Campus Chapter — launching soon at ${params.college} (${params.city})!`,
    `"${TAGLINE}"`,
    '100% free public speaking, weekend competitions, mock interviews & leadership community.',
    `Sign up free here: ${LINKS.memberSignupForm}`,
    `Campus coordinator: ${params.lead}`,
  ].join('\n');
}

/** Generates a 2D boolean QR module matrix (`true` = dark module) for `text`. */
export function buildQrMatrix(text: string): readonly (readonly boolean[])[] {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const rows: boolean[][] = [];
  for (let r = 0; r < count; r += 1) {
    const row: boolean[] = [];
    for (let c = 0; c < count; c += 1) {
      row.push(qr.isDark(r, c));
    }
    rows.push(row);
  }
  return rows;
}
