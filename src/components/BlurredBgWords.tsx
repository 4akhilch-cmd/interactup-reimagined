/**
 * @module components/BlurredBgWords
 * Static monumental blurred speaking-word watermark behind Speak Booth,
 * Programmes, and Join. Zero animation (`contain: paint`) so blur never repaints on scroll.
 */
import type { ReactElement } from 'react';
import { useUiLang } from './useUiLang';
import './blurred-bg-words.css';

/** Supported section keys for {@link BlurredBgWords}. */
export type BgWordsSection = 'booth' | 'programmes' | 'join';

const BG_WORDS: Readonly<Record<BgWordsSection, Readonly<{ en: string; hi: string }>>> = {
  booth: {
    en: 'Breathe · Pause · Speak · Again',
    hi: 'साँस लो · रुको · बोलो · फिर से',
  },
  programmes: {
    en: 'Pitch · Debate · Lead · Perform',
    hi: 'पिच · बहस · नेतृत्व · मंच',
  },
  join: {
    en: 'Start · Show up · Speak up',
    hi: 'शुरू करो · आगे आओ · खुलकर बोलो',
  },
};

/**
 * Renders a static, `aria-hidden`, paint-contained blurred word layer behind a section.
 * @param props - Which section word set to render.
 * @returns Decorative background word layer.
 */
export function BlurredBgWords({ section }: { readonly section: BgWordsSection }): ReactElement {
  const { lang } = useUiLang();
  return (
    <div className="bg-words-layer" aria-hidden="true">
      <span className="bg-words-text">{BG_WORDS[section][lang]}</span>
    </div>
  );
}
