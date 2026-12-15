/**
 * @module core/enquiry
 * Unified Zod schema and WhatsApp fallback builder for `POST /api/enquiry`.
 */
import { z } from 'zod';
import { LINKS } from '../content/links';

/** Strict Zod schema for the unified 4-audience enquiry inbox. */
export const EnquiryRequestSchema = z.object({
  kind: z.enum(['student', 'college', 'company', 'founder']),
  name: z.string().trim().min(2, 'Enter your name.').max(120),
  email: z.email('Enter a valid email address.').max(160),
  org: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  message: z.string().trim().min(5, 'Add a short note so we can help.').max(1500),
  trackId: z.string().trim().max(60).optional(),
  website: z.string().max(200).optional(),
});

/** Validated enquiry payload. */
export type EnquiryRequest = z.infer<typeof EnquiryRequestSchema>;

/** Response returned by `POST /api/enquiry`. */
export interface EnquiryResponse {
  readonly ok: true;
  readonly delivered: boolean;
  readonly whatsapp: string;
}

/** Formats an enquiry into a clean prefilled `wa.me` deep link. */
export function buildEnquiryWhatsAppUrl(input: EnquiryRequest): string {
  const lines = [
    `Hi InteractUp Team (${input.kind} enquiry):`,
    `Name: ${input.name} (${input.email})`,
  ];
  if (input.org) lines.push(`Organisation: ${input.org}`);
  if (input.city) lines.push(`City: ${input.city}`);
  if (input.trackId) lines.push(`Track: ${input.trackId}`);
  lines.push(`Details: ${input.message}`);
  return `${LINKS.whatsappTeam}?text=${encodeURIComponent(lines.join('\n'))}`;
}
