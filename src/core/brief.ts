/**
 * @module core/brief
 * Zod validation and WhatsApp message composer for company live-project briefs.
 */
import { z } from 'zod';
import { CITIES, OTHER_HUBS_LABEL, PROJECT_TRACKS } from '../content/impact';
import { LINKS } from '../content/links';

/** Selectable city options derived strictly from `src/content/impact.ts`. */
export const CITY_CHOICES: readonly string[] = [...CITIES.map((c) => c.name), OTHER_HUBS_LABEL];

/** Standard project timeline choices. */
export const TIMELINE_OPTIONS: readonly string[] = [
  'Within 2 weeks',
  'This month',
  'Next quarter',
  'Flexible / exploratory',
];

const TRACK_IDS = new Set(PROJECT_TRACKS.map((t) => t.id));

/** Strict Zod schema for validating a company live-project brief. */
export const ProjectBriefSchema = z.object({
  companyName: z.string().trim().min(2, 'Enter your company or brand name.').max(120),
  projectTrackId: z
    .string()
    .refine((id) => TRACK_IDS.has(id), 'Choose a valid InteractUp project track.'),
  cities: z.array(z.string().min(1)).min(1, 'Select at least one city or hub.'),
  locations: z.coerce
    .number()
    .int('Enter a whole number of locations.')
    .min(1, 'Enter at least 1 location.')
    .max(10_000, 'Enter 10,000 or fewer locations.'),
  timeline: z.string().trim().min(2, 'Choose a target timeline.').max(80),
  contactName: z.string().trim().min(2, 'Enter your name for the InteractUp team.').max(100),
});

/** Validated company project brief. */
export type ProjectBrief = z.infer<typeof ProjectBriefSchema>;

/** Raw form values before validation. */
export interface ProjectBriefInput {
  readonly companyName: string;
  readonly projectTrackId: string;
  readonly cities: readonly string[];
  readonly locations: string;
  readonly timeline: string;
  readonly contactName: string;
}

/** Field-keyed inline validation errors. */
export type BriefFieldErrors = Partial<Record<keyof ProjectBriefInput, string>>;

/** Result of {@link validateProjectBrief}. */
export type BriefValidationResult =
  | { readonly ok: true; readonly data: ProjectBrief }
  | { readonly ok: false; readonly errors: BriefFieldErrors };

/**
 * Validates raw form values against {@link ProjectBriefSchema}.
 * @param input - Unvalidated form values.
 * @returns Parsed brief or field-level error messages.
 */
export function validateProjectBrief(input: ProjectBriefInput): BriefValidationResult {
  const parsed = ProjectBriefSchema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };

  const errors: BriefFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof ProjectBriefInput | undefined;
    if (key && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return { ok: false, errors };
}

/** Resolves a track ID to its display name. */
function getTrackName(trackId: string): string {
  return PROJECT_TRACKS.find((t) => t.id === trackId)?.name ?? trackId;
}

/**
 * Formats a validated project brief into a clean WhatsApp message.
 * @param brief - Validated brief data.
 * @returns Plain-text message ready for WhatsApp or clipboard.
 */
export function buildBriefMessage(brief: ProjectBrief): string {
  const unit = brief.locations === 1 ? 'location' : 'locations';
  return [
    'Hi InteractUp Team, we would like to discuss a live project:',
    `Company: ${brief.companyName}`,
    `Project track: ${getTrackName(brief.projectTrackId)}`,
    `Cities: ${brief.cities.join(', ')}`,
    `Scale: ${String(brief.locations)} ${unit}`,
    `Timeline: ${brief.timeline}`,
    `Contact: ${brief.contactName}`,
  ].join('\n');
}

/**
 * Builds the prefilled `wa.me` URL targeting `LINKS.whatsappTeam`.
 * @param brief - Validated brief data.
 * @returns Fully encoded WhatsApp deep link.
 */
export function buildWhatsAppBriefUrl(brief: ProjectBrief): string {
  return `${LINKS.whatsappTeam}?text=${encodeURIComponent(buildBriefMessage(brief))}`;
}
