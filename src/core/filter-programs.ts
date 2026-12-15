/**
 * @module core/filter-programs
 * Pure filtering and labelling helpers for the InteractUp Programme Explorer.
 */
import type { Audience, Program, ProgramTrack } from '../content/programs';

/** Track filter value including the unfiltered `'all'` option. */
export type TrackFilter = ProgramTrack | 'all';

/** Filter chip metadata for a programme track. */
export interface TrackOption {
  readonly id: TrackFilter;
  readonly label: string;
}

/** Ordered track filter chips matching InteractUp's four ecosystems. */
export const TRACK_OPTIONS: readonly TrackOption[] = [
  { id: 'all', label: 'All tracks' },
  { id: 'stage', label: 'Soft Skills & Stage' },
  { id: 'careers', label: 'Hard Skills & Careers' },
  { id: 'startups', label: 'Execution & Startups' },
  { id: 'wellness', label: 'Wellness & Global' },
];

/** Display labels for each visitor audience. */
export const AUDIENCE_LABELS: Readonly<Record<Audience, string>> = {
  student: 'Students',
  college: 'Colleges',
  company: 'Companies',
  founder: 'Founders',
};

/** Options accepted by {@link filterPrograms}. */
export interface ProgramFilterOptions {
  readonly track: TrackFilter;
  readonly audience: Audience | null;
  readonly onlyForMe: boolean;
}

const TRACK_LABEL_MAP: Readonly<Record<ProgramTrack, string>> = {
  stage: 'Soft Skills & Stage',
  careers: 'Hard Skills & Careers',
  startups: 'Execution & Startups',
  wellness: 'Wellness & Global',
};

/** Returns the human-readable label for a {@link ProgramTrack}. */
export function getTrackLabel(track: ProgramTrack): string {
  return TRACK_LABEL_MAP[track];
}

/**
 * Filters `programs` by selected track and optional active audience lens.
 * @param programs - Full list of InteractUp programmes.
 * @param options - Track selection, active audience and "only for me" toggle.
 * @returns Matching programmes in their original order.
 */
export function filterPrograms(
  programs: readonly Program[],
  options: ProgramFilterOptions,
): readonly Program[] {
  return programs.filter((program) => {
    const matchesTrack = options.track === 'all' || program.track === options.track;
    const matchesAudience =
      !options.onlyForMe ||
      options.audience === null ||
      program.audiences.includes(options.audience);
    return matchesTrack && matchesAudience;
  });
}
