/**
 * @module components/Footer
 * Poster Band #3 (final Join CTA with word-by-word staggered reveal in deep
 * green + marigold) followed by the crisp Paper application portal linking
 * every real InteractUp destination from `src/content/links.ts`.
 */
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { MISSION } from '../content/impact';
import { LINKS, type Cta } from '../content/links';
import { ComfortButton } from './ComfortPanel';
import { DisclosureDrawer } from './DisclosureDrawer';
import { isReducedMotion } from './motionPrefs';
import { useUiLang } from './useUiLang';

const EXTERNAL_REL = 'noopener noreferrer';
const EXTERNAL_TARGET = '_blank';

interface LinkGroup {
  readonly title: string;
  readonly index: string;
  readonly links: readonly Cta[];
}

/** All InteractUp application and community destinations grouped by purpose. */
export const PORTAL_GROUPS: readonly LinkGroup[] = [
  {
    index: '01',
    title: 'Community & Socials',
    links: [
      { label: 'WhatsApp Community (Free)', href: LINKS.whatsappCommunity },
      { label: 'Member Sign-Up Form', href: LINKS.memberSignupForm },
      { label: 'Message the InteractUp Team', href: LINKS.whatsappTeam },
      { label: 'LinkedIn', href: LINKS.linkedin },
      { label: 'Instagram', href: LINKS.instagram },
      { label: 'New Delhi Immersion Edition', href: LINKS.immersionNewDelhi },
    ],
  },
  {
    index: '02',
    title: 'Speaking & Stage Forms',
    links: [
      { label: 'Fluency & Weekend Coaching', href: LINKS.fluencyCoachingForm },
      { label: 'Theatre Group Application', href: LINKS.theatreForm },
      { label: 'Connect Circle Registration', href: LINKS.connectCircleForm },
      { label: 'LinkedIn Personal Branding', href: LINKS.linkedinBranding },
    ],
  },
  {
    index: '03',
    title: 'Careers & Founders Forms',
    links: [
      { label: 'Mind Nutrients (Invite-only)', href: LINKS.mindNutrientsForm },
      { label: 'Blueprint Syndicate & Startups', href: LINKS.blueprintSyndicateForm },
      { label: 'Professionals — City Chapters', href: LINKS.professionalsCityForm },
      { label: 'Professionals — Corporate Circle', href: LINKS.professionalsCorporateForm },
    ],
  },
];

function PortalColumn({ group }: { readonly group: LinkGroup }): ReactElement {
  return (
    <div className="paper-card footer-col">
      <span className="card-index">{group.index}</span>
      <h3>{group.title}</h3>
      <ul className="footer-link-list">
        {group.links.map((item) => (
          <li key={item.label}>
            <a href={item.href} target={EXTERNAL_TARGET} rel={EXTERNAL_REL}>
              <span>{item.label}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function useRevealOnce(): [RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(
    () => isReducedMotion() || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (revealed || !ref.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setRevealed(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    obs.observe(ref.current);
    return () => {
      obs.disconnect();
    };
  }, [revealed]);

  return [ref, revealed];
}

function JoinPosterBanner(): ReactElement {
  const { t } = useUiLang();
  const [bannerRef, revealed] = useRevealOnce();
  const titleClass = revealed ? 'poster-display poster-display-in' : 'poster-display';

  return (
    <div ref={bannerRef} className="poster-band footer-poster-band">
      <div className="container footer-poster-inner">
        <div className="footer-lead">
          <p className="poster-kicker">{t.footerKicker}</p>
          <h2 id="join-heading" className={titleClass}>
            <span className="poster-word poster-word-0">STEP</span>{' '}
            <span className="poster-word poster-word-1">INTO</span>{' '}
            <span className="poster-word poster-word-2 poster-accent">INTERACTUP.</span>
          </h2>
          <p className="poster-lede">{MISSION}</p>
        </div>
        <div className="footer-cta-row">
          <a
            className="btn-poster"
            href={LINKS.whatsappCommunity}
            target={EXTERNAL_TARGET}
            rel={EXTERNAL_REL}
          >
            {t.footerCta}
          </a>
          <a
            className="link-underlined-cream"
            href={LINKS.whatsappTeam}
            target={EXTERNAL_TARGET}
            rel={EXTERNAL_REL}
          >
            {t.footerPartner}
          </a>
        </div>
      </div>
    </div>
  );
}

function FooterJudgeRow(): ReactElement {
  return (
    <div className="footer-judges" aria-label="For judges and InteractUp staff">
      <span className="footer-judges-label">For judges &amp; InteractUp staff:</span>
      <a href="/judge">60s judge guide</a>
      <span aria-hidden="true">·</span>
      <a href="/case-study">Case study</a>
      <span aria-hidden="true">·</span>
      <a href="/ops">Ops console</a>
      <span aria-hidden="true">·</span>
      <a href="/verify">Verify a scorecard</a>
      <span aria-hidden="true">·</span>
      <a href="/api/health">System health</a>
    </div>
  );
}

/**
 * Renders the `#join` footer with Poster Band #3 and the Paper application portal.
 * @returns The footer landmark element.
 */
export function Footer(): ReactElement {
  return (
    <footer id="join" className="site-footer" aria-labelledby="join-heading">
      <JoinPosterBanner />
      <div className="container footer-portal">
        <DisclosureDrawer
          id="portal"
          kicker="All 14 Official Forms & Socials"
          title="Application & Community Portal"
          teaser="Direct links to WhatsApp communities, speaking forms, theatre, careers & founder tracks."
          openLabel="Open all 14 links →"
        >
          <div className="footer-grid">
            {PORTAL_GROUPS.map((group) => (
              <PortalColumn key={group.title} group={group} />
            ))}
          </div>
        </DisclosureDrawer>
        <FooterJudgeRow />
        <div className="footer-bottom">
          <span>InteractUp — Global Public Speaking &amp; Leadership Community</span>
          <span className="footer-bottom-links">
            <a href="/case-study">Case study: old site vs new</a>
            <a href="/partners">Partner One-Pager (A4)</a>
            <ComfortButton />
          </span>
        </div>
      </div>
    </footer>
  );
}
