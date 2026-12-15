/**
 * @module components/HeroStage
 * Editorial "Paper" hero: official Survey of India ink-line map on the right
 * (top on phone), full-quote sub-line, Instrument Serif "Start to be great."
 * headline with vermilion italic emphasis, ink pill CTA + underlined booth
 * link, followed by Poster Band #1 (StatsTicker).
 */
import type { ReactElement } from 'react';
import { HERO_SUBLINES_HI } from '../content/i18n-extra';
import { LINKS } from '../content/links';
import type { Audience } from '../content/programs';
import { IndiaLineMap } from './IndiaLineMap';
import { StatsTicker } from './StatsTicker';
import { useUiLang } from './useUiLang';

/** Tailored hero sub-lines shown when a visitor selects an audience door. */
export const AUDIENCE_SUBLINES: Readonly<Record<Audience, string>> = {
  student:
    'Free speaking showcases, mock interviews, fluency coaching and live projects across 45+ campuses.',
  college:
    'Launch an official InteractUp chapter for competitions, R&D integration, live projects and global delegations.',
  company:
    'Run pan-India audits, youth research, campus activations and managed competitions with 6,000+ members.',
  founder:
    'Prototype in Blueprint Syndicate, pitch in Start-Up Group and find peers in Connect Circle.',
};

/** Props for {@link HeroStage}. */
export interface HeroStageProps {
  readonly audience?: Audience | null;
  readonly onStartTour?: () => void;
}

function HeroActions({ onStartTour }: { readonly onStartTour?: () => void }): ReactElement {
  const { t } = useUiLang();
  return (
    <div className="hero-actions">
      <a
        className="btn btn-ink hero-primary-cta"
        href={LINKS.whatsappCommunity}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.heroCtaJoin}
      </a>
      <a className="link-underlined hero-secondary-link" href="#booth">
        {t.heroCtaBooth}
      </a>
      {onStartTour ? (
        <button type="button" className="btn btn-secondary hero-tour-btn" onClick={onStartTour}>
          {t.heroCtaTour}
        </button>
      ) : null}
      <a className="btn btn-outline hero-judge-pill" href="/judge">
        Judging? Start here →
      </a>
    </div>
  );
}

function resolveHeroLede(audience: Audience | null, lang: 'en' | 'hi', fallback: string): string {
  if (!audience) return fallback;
  return lang === 'hi' ? HERO_SUBLINES_HI[audience] : AUDIENCE_SUBLINES[audience];
}

/**
 * Renders the `#stage` Paper hero and the first green/marigold Poster stats band.
 * @param props Optional active audience to tailor the lede copy and tour trigger.
 * @returns The hero section and stats poster band.
 */
export function HeroStage({ audience = null, onStartTour }: HeroStageProps = {}): ReactElement {
  const { lang, t } = useUiLang();
  const lede = resolveHeroLede(audience, lang, t.heroMission);

  return (
    <>
      <section id="stage" className="hero-stage" aria-labelledby="stage-heading">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="kicker hero-kicker">
              <span>{t.heroKickerMain}</span>
              <span className="hero-kicker-break">{t.heroKickerSub}</span>
            </p>
            <p className="hero-quote">{t.heroQuote}</p>
            <h1 id="stage-heading" className="hero-headline">
              {t.heroTitleLead} <em className="hero-italic">{t.heroTitleAccent}</em>
            </h1>
            <p className="hero-mission">{lede}</p>
            <HeroActions onStartTour={onStartTour} />
          </div>
          <div className="hero-art">
            <IndiaLineMap interactive />
          </div>
        </div>
      </section>
      <StatsTicker />
    </>
  );
}
