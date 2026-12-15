/**
 * @module components/MemberBenefits
 * Compact "What you get as a member" list shown in the Students path: renders the
 * top 3 benefits by default with a "See all 8" disclosure toggle and dual student CTAs.
 */
import { useState, type ReactElement } from 'react';
import { MEMBER_BENEFITS } from '../content/impact';
import { LINKS } from '../content/links';

const INITIAL_BENEFIT_COUNT = 3;

function MemberBenefitsCtas({
  expanded,
  totalCount,
  onToggle,
}: {
  readonly expanded: boolean;
  readonly totalCount: number;
  readonly onToggle: () => void;
}): ReactElement {
  return (
    <div className="member-benefits-ctas">
      <a
        className="btn btn-ink"
        href={LINKS.whatsappCommunity}
        target="_blank"
        rel="noopener noreferrer"
      >
        Join free on WhatsApp
      </a>
      <a
        className="btn btn-outline"
        href={LINKS.memberSignupForm}
        target="_blank"
        rel="noopener noreferrer"
      >
        Fill the member form
      </a>
      <button
        type="button"
        className="link-underlined member-benefits-more"
        aria-expanded={expanded}
        aria-controls="member-benefits-list"
        onClick={onToggle}
      >
        {expanded ? 'Show top 3' : `See all ${String(totalCount)} →`}
      </button>
    </div>
  );
}

/**
 * Renders the top 3 InteractUp member benefits (expandable to all 8) and dual student CTAs.
 * @returns The member benefits card block.
 */
export function MemberBenefits(): ReactElement {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? MEMBER_BENEFITS : MEMBER_BENEFITS.slice(0, INITIAL_BENEFIT_COUNT);

  return (
    <div id="member-benefits" className="paper-card member-benefits">
      <div className="member-benefits-head">
        <p className="card-index">For students &amp; members · 100% Free</p>
        <h3 className="member-benefits-title">What you get as a member</h3>
      </div>
      <ol id="member-benefits-list" className="member-benefits-list">
        {visible.map((item, idx) => (
          <li key={item.text} className="member-benefit-item">
            <span className="member-benefit-num">{String(idx + 1).padStart(2, '0')}</span>
            <span className="member-benefit-text">
              {item.text}
              {item.soon ? <span className="soon-pill">Coming soon</span> : null}
            </span>
          </li>
        ))}
      </ol>
      <MemberBenefitsCtas
        expanded={expanded}
        totalCount={MEMBER_BENEFITS.length}
        onToggle={() => {
          setExpanded((prev) => !prev);
        }}
      />
    </div>
  );
}
