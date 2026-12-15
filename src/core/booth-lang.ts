/**
 * @module core/booth-lang
 * Supported Indian languages for the Speak Booth: BCP-47 speech recognition codes,
 * native labels, screen-reader `lang` tags, browser detection and localStorage persistence.
 */

/** BCP-47 language codes supported by the Speak Booth. */
export type BoothLangCode = 'en-IN' | 'hi-IN' | 'ta-IN' | 'te-IN' | 'bn-IN' | 'mr-IN' | 'kn-IN';

/** Level of filler-word checking supported for a language. */
export type FillerSupport = 'full' | 'hint' | 'none';

/** Metadata for one selectable Speak Booth language. */
export interface BoothLanguage {
  readonly code: BoothLangCode;
  readonly htmlLang: string;
  readonly nativeLabel: string;
  readonly englishName: string;
  readonly fillerSupport: FillerSupport;
}

/** LocalStorage key persisting the speaker's chosen booth language. */
export const BOOTH_LANG_STORAGE_KEY = 'iu-booth-lang';

/** Ordered list of languages shown in the Speak Booth segmented control. */
export const BOOTH_LANGUAGES: readonly BoothLanguage[] = [
  {
    code: 'en-IN',
    htmlLang: 'en',
    nativeLabel: 'English',
    englishName: 'English',
    fillerSupport: 'full',
  },
  {
    code: 'hi-IN',
    htmlLang: 'hi',
    nativeLabel: 'हिन्दी',
    englishName: 'Hindi',
    fillerSupport: 'hint',
  },
  {
    code: 'ta-IN',
    htmlLang: 'ta',
    nativeLabel: 'தமிழ்',
    englishName: 'Tamil',
    fillerSupport: 'none',
  },
  {
    code: 'te-IN',
    htmlLang: 'te',
    nativeLabel: 'తెలుగు',
    englishName: 'Telugu',
    fillerSupport: 'none',
  },
  {
    code: 'bn-IN',
    htmlLang: 'bn',
    nativeLabel: 'বাংলা',
    englishName: 'Bengali',
    fillerSupport: 'none',
  },
  {
    code: 'mr-IN',
    htmlLang: 'mr',
    nativeLabel: 'मराठी',
    englishName: 'Marathi',
    fillerSupport: 'none',
  },
  {
    code: 'kn-IN',
    htmlLang: 'kn',
    nativeLabel: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    fillerSupport: 'none',
  },
];

/** Tuple of supported BCP-47 language codes for Zod schemas. */
export const BOOTH_LANG_CODES = [
  'en-IN',
  'hi-IN',
  'ta-IN',
  'te-IN',
  'bn-IN',
  'mr-IN',
  'kn-IN',
] as const;

const DEFAULT_LANG: BoothLanguage = BOOTH_LANGUAGES[0] ?? {
  code: 'en-IN',
  htmlLang: 'en',
  nativeLabel: 'English',
  englishName: 'English',
  fillerSupport: 'full',
};

/** Resolves any BCP-47 tag (e.g. `hi`, `hi-IN`, `ta`) to a supported {@link BoothLanguage}. */
export function resolveBoothLanguage(raw?: string | null): BoothLanguage {
  if (!raw) return DEFAULT_LANG;
  const norm = raw.trim().toLowerCase();
  const exact = BOOTH_LANGUAGES.find((l) => l.code.toLowerCase() === norm);
  if (exact) return exact;
  const prefix = norm.split('-')[0] ?? '';
  return BOOTH_LANGUAGES.find((l) => l.htmlLang === prefix) ?? DEFAULT_LANG;
}

/** Reads persisted language from localStorage, falling back to `browserLang` / `navigator.language`. */
export function detectDefaultBoothLang(browserLang?: string): BoothLangCode {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(BOOTH_LANG_STORAGE_KEY);
      if (saved) return resolveBoothLanguage(saved).code;
    }
  } catch {
    // Ignore storage access errors in private browsing.
  }
  const navLang =
    browserLang ?? (typeof navigator !== 'undefined' ? navigator.language : undefined);
  return resolveBoothLanguage(navLang).code;
}

/** Persists the speaker's selected language in `localStorage` (`iu-booth-lang`). */
export function persistBoothLang(code: BoothLangCode): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(BOOTH_LANG_STORAGE_KEY, code);
    }
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}
