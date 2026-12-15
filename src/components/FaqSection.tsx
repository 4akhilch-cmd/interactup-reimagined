/**
 * @module components/FaqSection
 * Editorial Paper accordion ("Asked often") rendered right before `#join`,
 * backed by `FAQ_ITEMS` in `src/content/faq.ts`.
 */
import { useState, type ReactElement } from 'react';
import { FAQ_ITEMS, type FaqItem } from '../content/faq';
import { FAQ_ANSWERS_HI } from '../content/i18n-extra';
import { useUiLang } from './useUiLang';

const INITIAL_FAQ_COUNT = 4;

interface FaqRowProps {
  readonly item: FaqItem;
  readonly idx: number;
  readonly expanded: boolean;
  readonly question: string;
  readonly answer: string;
  readonly onToggle: () => void;
}

function FaqRow({ item, idx, expanded, question, answer, onToggle }: FaqRowProps): ReactElement {
  const panelId = `faq-panel-${item.id}`;
  return (
    <div className="faq-item">
      <h3 className="faq-heading">
        <button
          type="button"
          className={expanded ? 'faq-trigger faq-trigger-open' : 'faq-trigger'}
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="faq-num">{String(idx + 1).padStart(2, '0')}</span>
          <span className="faq-q">{question}</span>
          <span className="faq-icon" aria-hidden="true">
            {expanded ? '−' : '+'}
          </span>
        </button>
      </h3>
      {expanded ? (
        <div id={panelId} className="faq-panel">
          <p>{answer}</p>
        </div>
      ) : null}
    </div>
  );
}

function faqMoreLabel(showAll: boolean, lang: 'en' | 'hi'): string {
  if (showAll) return lang === 'hi' ? 'कम सवाल दिखाएं' : 'Show fewer questions';
  return lang === 'hi'
    ? `सभी ${String(FAQ_ITEMS.length)} सवाल देखें →`
    : `See all ${String(FAQ_ITEMS.length)} questions →`;
}

/**
 * Renders the accessible `#faq` accordion list (top 4 shown initially, expandable to all).
 * @returns The FAQ accordion list element.
 */
export function FaqSection(): ReactElement {
  const { lang, t } = useUiLang();
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? FAQ_ITEMS : FAQ_ITEMS.slice(0, INITIAL_FAQ_COUNT);

  return (
    <div className="faq-list">
      {visible.map((item, idx) => (
        <FaqRow
          key={item.id}
          item={item}
          idx={idx}
          expanded={openId === item.id}
          question={t.faqQuestions[item.id] ?? item.question}
          answer={lang === 'hi' ? (FAQ_ANSWERS_HI[item.id] ?? item.answer) : item.answer}
          onToggle={() => {
            setOpenId(openId === item.id ? null : item.id);
          }}
        />
      ))}
      {FAQ_ITEMS.length > INITIAL_FAQ_COUNT ? (
        <button
          type="button"
          className="link-underlined faq-more-btn"
          aria-expanded={showAll}
          onClick={() => {
            setShowAll((prev) => !prev);
          }}
        >
          {faqMoreLabel(showAll, lang)}
        </button>
      ) : null}
    </div>
  );
}
