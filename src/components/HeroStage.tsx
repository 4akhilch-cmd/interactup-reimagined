/**
 * @module components/HeroStage
 * Executive "InteractUp Editorial" hero: mono quote eyebrow, monumental Montserrat
 * "Start to be great." headline, exactly 2 CTAs (ink pill + outline pill), verified
 * mono trust line, quiet mono utility row (60-s tour + /judge), and an offset 3-photo
 * poster collage of real InteractUp speakers (2-photo horizontal strip on phone),
 * followed by Poster Band #1 (StatsTicker + interactive "Where we meet" India map).
 */
import type { ReactElement } from 'react';
import { HERO_SUBLINES_HI } from '../content/i18n-extra';
import { LINKS } from '../content/links';
import type { Audience } from '../content/programs';
import { HeroPhotoExpand } from '../effects/HeroPhotoExpand';
import { HeroTextFill } from '../effects/HeroTextFill';
import { HeroLightMomentum } from './HeroLightMomentum';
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

interface StagePhoto {
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
  readonly className: string;
  readonly priority?: boolean;
}

const STAGE_PHOTOS: readonly StagePhoto[] = [
  {
    src: '/moments/moment-01-640.webp',
    alt: 'InteractUp student speaking into a microphone at a podium before an audience and panel',
    caption: 'Live Stage · Core',
    className: 'hero-frame hero-frame-1',
    priority: true,
  },
  {
    src: '/moments/moment-02-640.webp',
    alt: 'InteractUp speaker leading an interactive campus circle session with a clip-on mic',
    caption: 'Fluency Circle',
    className: 'hero-frame hero-frame-2',
  },
  {
    src: '/moments/moment-03-640.webp',
    alt: 'InteractUp Theatre Group members performing live on a lit auditorium stage',
    caption: 'Theatre Stage',
    className: 'hero-frame hero-frame-3',
  },
];

/** Props for {@link HeroStage}. */
export interface HeroStageProps {
  readonly audience?: Audience | null;
  readonly onStartTour?: () => void;
}

function HeroCollage(): ReactElement {
  return (
    <div className="hero-collage" aria-label="InteractUp speakers on real stages">
      {STAGE_PHOTOS.map((photo) => (
        <figure key={photo.src} className={photo.className}>
          <img
            src={photo.src}
            alt={photo.alt}
            width={640}
            height={361}
            decoding="async"
            fetchPriority={photo.priority ? 'high' : undefined}
            loading={photo.priority ? 'eager' : 'lazy'}
          />
          <figcaption className="hero-frame-cap">{photo.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function HeroUtility({
  hi,
  tourLabel,
  onStartTour,
}: {
  readonly hi: boolean;
  readonly tourLabel: string;
  readonly onStartTour?: () => void;
}): ReactElement {
  return (
    <div className="hero-utility">
      {onStartTour ? (
        <>
          <button type="button" className="hero-utility-link" onClick={onStartTour}>
            {tourLabel}
          </button>
          <span aria-hidden="true">·</span>
        </>
      ) : null}
      <a className="hero-utility-link" href="/judge">
        {hi ? 'जज कर रहे हैं? यहाँ शुरू करें →' : 'Judging? Start here →'}
      </a>
    </div>
  );
}

function HeroActions({ onStartTour }: { readonly onStartTour?: () => void }): ReactElement {
  const { lang, t } = useUiLang();
  const hi = lang === 'hi';
  return (
    <>
      <div className="hero-actions">
        <a
          className="btn btn-ink hero-primary-cta"
          href={LINKS.whatsappCommunity}
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{t.heroCtaJoin}</span>
          <span className="btn-arrow" aria-hidden="true">
            →
          </span>
        </a>
        <a className="btn btn-outline hero-secondary-cta" href="#booth">
          <span>{hi ? 'स्पीक बूथ आज़माएं · 30 सेकंड' : 'Try the Speak Booth · 30 s'}</span>
          <span className="btn-arrow" aria-hidden="true">
            →
          </span>
        </a>
      </div>
      <p className="hero-trust">
        {hi
          ? '6,000+ सदस्य · 45+ कैंपस चैप्टर्स · 13 प्रोग्राम्स · 100% फ्री'
          : '6,000+ members · 45+ campus chapters · 13 programmes · 100% free'}
      </p>
      <HeroUtility hi={hi} tourLabel={t.heroCtaTour} onStartTour={onStartTour} />
    </>
  );
}

function resolveHeroLede(audience: Audience | null, lang: 'en' | 'hi', fallback: string): string {
  if (!audience) return fallback;
  return lang === 'hi' ? HERO_SUBLINES_HI[audience] : AUDIENCE_SUBLINES[audience];
}

/**
 * Renders the `#stage` executive poster hero and Poster Band #1 (Stats + India map).
 * @param props Optional active audience to tailor the lede copy and tour trigger.
 * @returns The hero section and stats poster band.
 */
export function HeroStage({ audience = null, onStartTour }: HeroStageProps = {}): ReactElement {
  const { lang, t } = useUiLang();
  const lede = resolveHeroLede(audience, lang, t.heroMission);

  return (
    <>
      <section id="stage" className="hero-stage" aria-labelledby="stage-heading">
        <HeroLightMomentum />
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="kicker hero-quote-eyebrow">{t.heroQuote}</p>
            <h1 id="stage-heading" className="hero-headline">
              {t.heroTitleLead} <em className="hero-italic">{t.heroTitleAccent}</em>
            </h1>
            <HeroTextFill />
            <p className="hero-mission">{lede}</p>
            <HeroActions onStartTour={onStartTour} />
          </div>
          <div className="hero-art">
            <HeroCollage />
          </div>
        </div>
      </section>
      <HeroPhotoExpand />
      <StatsTicker />
    </>
  );
}
