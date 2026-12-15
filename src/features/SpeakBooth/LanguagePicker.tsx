/**
 * @module features/SpeakBooth/LanguagePicker
 * Accessible segmented radiogroup letting speakers choose English or one of 6
 * Indian languages for live speech recognition, word counting and AI coaching.
 */
import type { KeyboardEvent, ReactElement } from 'react';
import { BOOTH_LANGUAGES, type BoothLangCode } from '../../core/booth-lang';

/** Props for {@link LanguagePicker}. */
export interface LanguagePickerProps {
  readonly value: BoothLangCode;
  readonly disabled?: boolean;
  readonly onChange: (code: BoothLangCode) => void;
}

function nextLanguageCode(idx: number, key: string): BoothLangCode | null {
  if (key !== 'ArrowRight' && key !== 'ArrowLeft') return null;
  const delta = key === 'ArrowRight' ? 1 : -1;
  const nextIdx = (idx + delta + BOOTH_LANGUAGES.length) % BOOTH_LANGUAGES.length;
  return BOOTH_LANGUAGES[nextIdx]?.code ?? null;
}

/**
 * Renders an accessible `radiogroup` of Indian languages with `lang` attributes
 * for screen readers and Left/Right arrow keyboard navigation.
 */
export function LanguagePicker({
  value,
  disabled = false,
  onChange,
}: LanguagePickerProps): ReactElement {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number): void => {
    const next = nextLanguageCode(idx, event.key);
    if (!next) return;
    event.preventDefault();
    onChange(next);
  };

  return (
    <div className="sb-lang-bar" role="radiogroup" aria-label="Speaking language">
      {BOOTH_LANGUAGES.map((item, idx) => {
        const selected = item.code === value;
        return (
          <button
            key={item.code}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${item.englishName} (${item.nativeLabel})`}
            lang={item.htmlLang}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            className={selected ? 'sb-lang-btn sb-lang-btn-active' : 'sb-lang-btn'}
            onClick={() => {
              onChange(item.code);
            }}
            onKeyDown={(e) => {
              handleKeyDown(e, idx);
            }}
          >
            {item.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
