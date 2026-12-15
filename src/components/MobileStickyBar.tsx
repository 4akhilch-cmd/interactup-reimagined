/**
 * @module components/MobileStickyBar
 * Slim mobile-only sticky bottom CTA bar shown after scrolling past `#stage`
 * and automatically hidden while the `#join` footer is visible.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { LINKS } from '../content/links';

function WhatsAppIcon(): ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 9.2c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c.5.9 1.3 1.7 2.2 2.2l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.4.7-.6.3-1.7.4-3.2-.3-1.6-.7-3.4-2.5-4.1-4.1-.7-1.5-.6-2.6-.3-3.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Renders the slim sticky mobile CTA bar when scrolled between hero and footer.
 * @returns The sticky bar or null when hidden.
 */
export function MobileStickyBar(): ReactElement | null {
  const [heroVisible, setHeroVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const stage = document.getElementById('stage');
    const footer = document.getElementById('join');
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target.id === 'stage') setHeroVisible(entry.isIntersecting);
          if (entry.target.id === 'join') setFooterVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );
    if (stage) obs.observe(stage);
    if (footer) obs.observe(footer);
    return () => {
      obs.disconnect();
    };
  }, []);

  if (heroVisible || footerVisible) return null;

  return (
    <div className="mobile-sticky-bar" role="region" aria-label="Quick join">
      <a
        className="mobile-sticky-cta"
        href={LINKS.whatsappCommunity}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon />
        <span>Join InteractUp free</span>
      </a>
    </div>
  );
}
