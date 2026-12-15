/**
 * @module components/HeroStage
 * Editorial "Paper" hero: official Survey of India ink-line map on the right
 * (top on phone), full-quote sub-line, Instrument Serif "Start to be great."
 * headline with vermilion italic emphasis, ink pill CTA + underlined booth
 * link, followed by Poster Band #1 (StatsTicker).
 */
import type { ReactElement } from 'react';
import { MISSION, TAGLINE } from '../content/impact';
import { LINKS } from '../content/links';
import type { Audience } from '../content/programs';
import { IndiaLineMap } from './IndiaLineMap';
import { StatsTicker } from './StatsTicker';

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
}

/**
 * Renders the `#stage` Paper hero and the first green/marigold Poster stats band.
 * @param props Optional active audience to tailor the lede copy.
 * @returns The hero section and stats poster band.
 */
export function HeroStage({ audience = null }: HeroStageProps = {}): ReactElement {
  const lede = audience ? AUDIENCE_SUBLINES[audience] : MISSION;

  return (
    <>
      <section id="stage" className="hero-stage" aria-labelledby="stage-heading">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="kicker hero-kicker">
              <span>Free · Public speaking &amp; leadership</span>
              <span className="hero-kicker-break">Pan-India</span>
            </p>
            <p className="hero-quote">{TAGLINE}</p>
            <h1 id="stage-heading" className="hero-headline">
              Start to be <em className="hero-italic">great.</em>
            </h1>
            <p className="hero-mission">{lede}</p>
            <div className="hero-actions">
              <a
                className="btn btn-ink hero-primary-cta"
                href={LINKS.whatsappCommunity}
                target="_blank"
                rel="noopener noreferrer"
              >
                Join free on WhatsApp
              </a>
              <a className="link-underlined" href="#booth">
                Test your speaking in 30 s →
              </a>
            </div>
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
