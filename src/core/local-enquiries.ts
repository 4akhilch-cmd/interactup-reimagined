/**
 * @module core/local-enquiries
 * Browser-local enquiry log (last 10 submissions in `localStorage`) so judges
 * and founders can demo Campus Enquiry and Project Brief submissions on `/ops.html`
 * before `ENQUIRY_WEBHOOK_URL` is connected. Never sent to any third party.
 */

/** LocalStorage key shared between React forms and `public/ops.js`. */
export const LOCAL_ENQUIRIES_KEY = 'iu-local-enquiries';

const MAX_LOCAL_ENQUIRIES = 10;

/** One locally stored enquiry record displayed on `/ops.html`. */
export interface LocalEnquiryRecord {
  readonly time: string;
  readonly type: string;
  readonly name: string;
  readonly org: string;
  readonly city: string;
  readonly trackId: string;
  readonly message: string;
}

/** Reads the last 10 locally saved enquiries (newest first). */
export function loadLocalEnquiries(): readonly LocalEnquiryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ENQUIRIES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_LOCAL_ENQUIRIES) as LocalEnquiryRecord[];
  } catch {
    return [];
  }
}

/** Prepends a newly submitted enquiry to `localStorage` (capped at 10 entries). */
export function recordLocalEnquiry(
  entry: Omit<LocalEnquiryRecord, 'time'> & { readonly time?: string },
): readonly LocalEnquiryRecord[] {
  const next: LocalEnquiryRecord = {
    time: entry.time ?? new Date().toISOString(),
    type: entry.type,
    name: entry.name,
    org: entry.org,
    city: entry.city,
    trackId: entry.trackId,
    message: entry.message.slice(0, 280),
  };
  const list = [next, ...loadLocalEnquiries()].slice(0, MAX_LOCAL_ENQUIRIES);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCAL_ENQUIRIES_KEY, JSON.stringify(list));
    }
  } catch {
    // Ignore storage quota or private-mode errors.
  }
  return list;
}

/** Empties the locally stored enquiry list. */
export function clearLocalEnquiries(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(LOCAL_ENQUIRIES_KEY);
    }
  } catch {
    // Ignore storage errors.
  }
}
