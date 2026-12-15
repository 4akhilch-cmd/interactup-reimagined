/**
 * @module components/useUiLang
 * Context, persistence (`localStorage` + `?lang=hi`), `<html lang>` sync, and
 * `EN | हिं` toggle button for the Bharat-first UI chrome switcher.
 */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { UI_STRINGS, type UiLang, type UiStrings } from '../content/i18n';

const STORAGE_KEY = 'iu-ui-lang';

/** Value provided by {@link UiLangProvider}. */
export interface UiLangContextValue {
  readonly lang: UiLang;
  readonly t: UiStrings;
  readonly setLang: (next: UiLang) => void;
}

const UiLangContext = createContext<UiLangContextValue>({
  lang: 'en',
  t: UI_STRINGS.en,
  setLang: () => undefined,
});

function readInitialLang(): UiLang {
  if (typeof window === 'undefined') return 'en';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'hi' || param === 'en') return param;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

/**
 * Provides the active UI language (`en` | `hi`) and syncs `<html lang>` + `localStorage`.
 * @param props Child nodes.
 * @returns The language context provider.
 */
export function UiLangProvider({ children }: { readonly children: ReactNode }): ReactElement {
  const [lang, setLangState] = useState<UiLang>(readInitialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  return (
    <UiLangContext.Provider value={{ lang, t: UI_STRINGS[lang], setLang: setLangState }}>
      {children}
    </UiLangContext.Provider>
  );
}

/**
 * Reads the current UI language (`lang`), translated strings (`t`), and setter (`setLang`).
 * @returns The active {@link UiLangContextValue}.
 */
export function useUiLang(): UiLangContextValue {
  return useContext(UiLangContext);
}

/**
 * Renders the compact `EN | हिं` language toggle placed in the nav bar and mobile menu.
 * @returns The segmented toggle group.
 */
export function LangToggle(): ReactElement {
  const { lang, setLang } = useUiLang();
  return (
    <div className="lang-toggle" role="group" aria-label="Interface language">
      <button
        type="button"
        className={lang === 'en' ? 'lang-btn lang-btn-active' : 'lang-btn'}
        aria-label="English"
        aria-pressed={lang === 'en'}
        onClick={() => {
          setLang('en');
        }}
      >
        EN
      </button>
      <button
        type="button"
        className={lang === 'hi' ? 'lang-btn lang-btn-active' : 'lang-btn'}
        aria-label="हिन्दी (Hindi)"
        aria-pressed={lang === 'hi'}
        lang="hi"
        onClick={() => {
          setLang('hi');
        }}
      >
        हिं
      </button>
    </div>
  );
}
