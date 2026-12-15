/**
 * @module components/MemberBenefits
 * Compact numbered "What you get as a member" list shown in the Students path
 * right after the audience lens, rendered from `MEMBER_BENEFITS` with "Coming soon"
 * pills and dual WhatsApp + Member Form CTAs.
 */
import type { ReactElement } from 'react';
import { MEMBER_BENEFITS } from '../content/impact';
import { LINKS } from '../content/links';

/**
 * Renders the real InteractUp member benefits list and dual student CTAs.
 * @returns The member benefits card block.
 */
export function MemberBenefits(): ReactElement {
  return (
    <div id="member-benefits" className="paper-card member-benefits">
      <div className="member-benefits-head">
        <p className="card-index">For students &amp; members · 100% Free</p>
        <h3 className="member-benefits-title">What you get as a member</h3>
      </div>
      <ol className="member-benefits-list">
        {MEMBER_BENEFITS.map((item, idx) => (
          <li key={item.text} className="member-benefit-item">
            <span className="member-benefit-num">{String(idx + 1).padStart(2, '0')}</span>
            <span className="member-benefit-text">
              {item.text}
              {item.soon ? <span className="soon-pill">Coming soon</span> : null}
            </span>
          </li>
        ))}
      </ol>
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
          className="btn btn-secondary"
          href={LINKS.memberSignupForm}
          target="_blank"
          rel="noopener noreferrer"
        >
          Fill the member form
        </a>
      </div>
    </div>
  );
}
