/**
 * @module components/Footer
 * Monochrome ink Join banner + 4-column editorial footer (Explore, For colleges,
 * For partners, For judges & staff), full-width clipped "InteractUp" Montserrat 800
 * wordmark, and bottom colophon with official map note & GitHub source.
 */
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { MISSION } from '../content/impact';
import { LINKS, type Cta } from '../content/links';
import { BlurredBgWords } from './BlurredBgWords';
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
    title: 'Explore',
    links: [
      { label: 'WhatsApp Community (Free)', href: LINKS.whatsappCommunity },
      { label: 'Member Sign-Up Form', href: LINKS.memberSignupForm },
      { label: 'Fluency & Weekend Coaching', href: LINKS.fluencyCoachingForm },
      { label: 'Theatre Group Application', href: LINKS.theatreForm },
      { label: 'Connect Circle Registration', href: LINKS.connectCircleForm },
    ],
  },
  {
    index: '02',
    title: 'For colleges',
    links: [
      { label: 'Message the InteractUp Team', href: LINKS.whatsappTeam },
      { label: 'New Delhi Immersion Edition', href: LINKS.immersionNewDelhi },
      { label: 'Campus Chapter Starter Kit', href: '/chapter-kit' },
      { label: 'LinkedIn', href: LINKS.linkedin },
      { label: 'Instagram', href: LINKS.instagram },
    ],
  },
  {
    index: '03',
    title: 'For partners',
    links: [
      { label: 'Partner One-Pager (A4)', href: '/partners' },
      { label: 'LinkedIn Personal Branding', href: LINKS.linkedinBranding },
      { label: 'Mind Nutrients (Invite-only)', href: LINKS.mindNutrientsForm },
      { label: 'Blueprint Syndicate & Startups', href: LINKS.blueprintSyndicateForm },
      { label: 'Professionals — City Chapters', href: LINKS.professionalsCityForm },
      { label: 'Professionals — Corporate Circle', href: LINKS.professionalsCorporateForm },
    ],
  },
  {
    index: '04',
    title: 'For judges & staff',
    links: [
      { label: '60s judge guide', href: '/judge' },
      { label: 'Case study: old site vs new', href: '/case-study' },
      { label: 'Ops console', href: '/ops' },
      { label: 'Verify a scorecard', href: '/verify' },
      { label: 'Handoff guide', href: '/handoff' },
      { label: 'System health', href: '/api/health' },
    ],
  },
];

function PortalColumn({ group }: { readonly group: LinkGroup }): ReactElement {
  return (
    <div className="footer-col-clean">
      <p className="card-index">{group.title}</p>
      <ul className="footer-link-list">
        {group.links.map((item) => {
          const isExternal = item.href.startsWith('http');
          return (
            <li key={item.label}>
              <a
                href={item.href}
                target={isExternal ? EXTERNAL_TARGET : undefined}
                rel={isExternal ? EXTERNAL_REL : undefined}
              >
                <span>{item.label}</span>
                {isExternal ? <span aria-hidden="true">↗</span> : null}
              </a>
            </li>
          );
        })}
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

function JoinPosterCtas({
  cta,
  partner,
}: {
  readonly cta: string;
  readonly partner: string;
}): ReactElement {
  return (
    <div className="footer-cta-row">
      <a
        className="btn btn-ink btn-poster"
        href={LINKS.whatsappCommunity}
        target={EXTERNAL_TARGET}
        rel={EXTERNAL_REL}
      >
        <span>{cta}</span>
        <span className="btn-arrow" aria-hidden="true">
          →
        </span>
      </a>
      <a
        className="link-underlined-cream"
        href={LINKS.whatsappTeam}
        target={EXTERNAL_TARGET}
        rel={EXTERNAL_REL}
      >
        {partner}
      </a>
    </div>
  );
}

function JoinPosterBanner(): ReactElement {
  const { t } = useUiLang();
  const [bannerRef, revealed] = useRevealOnce();
  const titleClass = revealed ? 'poster-display poster-display-in' : 'poster-display';
  return (
    <div ref={bannerRef} className="poster-band footer-poster-band">
      <BlurredBgWords section="join" />
      <div className="container footer-poster-inner">
        <div className="footer-lead">
          <p className="poster-kicker">{t.footerKicker}</p>
          <h2 id="join-heading" className={titleClass}>
            <span className="poster-word poster-word-0">STEP</span>{' '}
            <span className="poster-word poster-word-1">INTO</span>{' '}
            <span className="poster-word poster-word-2">INTERACTUP.</span>
          </h2>
          <p className="poster-lede">{MISSION}</p>
        </div>
        <JoinPosterCtas cta={t.footerCta} partner={t.footerPartner} />
      </div>
    </div>
  );
}

function FooterJudgeRow(): ReactElement {
  const { lang } = useUiLang();
  const hi = lang === 'hi';
  return (
    <div className="footer-judges" aria-label="For judges and InteractUp staff">
      <span className="footer-judges-label">
        {hi ? 'जजों और InteractUp टीम के लिए:' : 'For judges & InteractUp staff:'}
      </span>
      <a href="/judge">{hi ? '60-सेकंड जज गाइड' : '60s judge guide'}</a>
      <span aria-hidden="true">·</span>
      <a href="/case-study">{hi ? 'केस स्टडी' : 'Case study'}</a>
      <span aria-hidden="true">·</span>
      <a href="/ops">{hi ? 'ऑप्स कंसोल' : 'Ops console'}</a>
      <span aria-hidden="true">·</span>
      <a href="/verify">{hi ? 'स्कोरकार्ड सत्यापित करें' : 'Verify a scorecard'}</a>
      <span aria-hidden="true">·</span>
      <a href="/api/health">{hi ? 'सिस्टम स्थिति' : 'System health'}</a>
    </div>
  );
}

function FooterColophon(): ReactElement {
  return (
    <>
      <div className="footer-wordmark-wrap" aria-hidden="true">
        <p className="container footer-wordmark">InteractUp</p>
      </div>
      <div className="container footer-bottom">
        <span>Official Survey of India outline · Built for InteractUp Nexus 2026</span>
        <span className="footer-bottom-links">
          <a
            href="https://github.com/akhil-4/interactup"
            target={EXTERNAL_TARGET}
            rel={EXTERNAL_REL}
          >
            Source on GitHub
          </a>
          <ComfortButton />
        </span>
      </div>
    </>
  );
}

/**
 * Renders the `#join` footer with ink Join banner, 4 editorial link columns,
 * full-width clipped "InteractUp" wordmark, and colophon.
 * @returns The footer landmark element.
 */
export function Footer(): ReactElement {
  const { lang } = useUiLang();
  const hi = lang === 'hi';
  return (
    <footer id="join" className="site-footer" aria-labelledby="join-heading">
      <JoinPosterBanner />
      <div className="container footer-portal">
        <DisclosureDrawer
          id="portal"
          kicker={hi ? 'सभी आधिकारिक लिंक और फ़ॉर्म' : 'Explore · Colleges · Partners · Judges'}
          title={hi ? 'आवेदन और कम्युनिटी पोर्टल' : 'All InteractUp Links & Forms'}
          teaser={
            hi
              ? 'WhatsApp कम्युनिटी, कॉलेज, पार्टनर्स और जज लिंक।'
              : 'Direct links for students, campus chapters, partners, and judges.'
          }
          openLabel={hi ? 'सभी 14 लिंक खोलें →' : 'Open all 14 links →'}
        >
          <div className="footer-grid-4">
            {PORTAL_GROUPS.map((group) => (
              <PortalColumn key={group.title} group={group} />
            ))}
          </div>
        </DisclosureDrawer>
        <FooterJudgeRow />
      </div>
      <FooterColophon />
    </footer>
  );
}
