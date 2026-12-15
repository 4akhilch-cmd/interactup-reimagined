/**
 * @module components/FaqSection
 * Editorial Paper accordion ("Asked often") rendered right before `#join`,
 * backed by `FAQ_ITEMS` in `src/content/faq.ts`.
 */
import { useState, type ReactElement } from 'react';
import { FAQ_ITEMS } from '../content/faq';
import { FAQ_ANSWERS_HI } from '../content/i18n-extra';
import { useUiLang } from './useUiLang';

/**
 * Renders the accessible `#faq` accordion list.
 * @returns The FAQ accordion list element.
 */
export function FaqSection(): ReactElement {
  const { lang, t } = useUiLang();
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  return (
    <div className="faq-list">
      {FAQ_ITEMS.map((item, idx) => {
        const expanded = openId === item.id;
        const panelId = `faq-panel-${item.id}`;
        return (
          <div key={item.id} className="faq-item">
            <h3 className="faq-heading">
              <button
                type="button"
                className={expanded ? 'faq-trigger faq-trigger-open' : 'faq-trigger'}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => {
                  setOpenId(expanded ? null : item.id);
                }}
              >
                <span className="faq-num">{String(idx + 1).padStart(2, '0')}</span>
                <span className="faq-q">{t.faqQuestions[item.id] ?? item.question}</span>
                <span className="faq-icon" aria-hidden="true">
                  {expanded ? '−' : '+'}
                </span>
              </button>
            </h3>
            {expanded ? (
              <div id={panelId} className="faq-panel">
                <p>{lang === 'hi' ? (FAQ_ANSWERS_HI[item.id] ?? item.answer) : item.answer}</p>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
