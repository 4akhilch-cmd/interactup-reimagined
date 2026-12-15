/**
 * @module components/AppSections
 * Dynamically ordered main-page sections (with Speak Booth as Poster Band #2 and
 * secondary tools tucked inside collapsed disclosures) and compact Audience Lens band.
 */
import type { ReactElement, ReactNode } from 'react';
import { AudienceLens } from './AudienceLens';
import { BlurredBgWords } from './BlurredBgWords';
import { DisclosureDrawer } from './DisclosureDrawer';
import { FoundersJourney } from './FoundersJourney';
import { MemberBenefits } from './MemberBenefits';
import { Section, type SectionAccent, type SectionVariant } from './Section';
import { useUiLang } from './useUiLang';
import { CircleQuiz, ProgramExplorer, SpeakBooth } from '../features';
import { createLazyFeature } from '../features/LazyFeature';
import type { useAudience } from '../hooks/useAudience';

const SKEL_COMPACT = 'lf-skel-quiz';
const FIRST_ORDERED_NUMBER = 2;

const LazyCompetitionsStrip = createLazyFeature(
  async () => ({ default: (await import('./CompetitionsStrip')).CompetitionsStrip }),
  SKEL_COMPACT,
  'Loading live competitions…',
);
const LazyCollegesStepper = createLazyFeature(
  async () => ({ default: (await import('./CollegesStepper')).CollegesStepper }),
  SKEL_COMPACT,
  'Loading campus chapter details…',
);
const LazyCompaniesShowcase = createLazyFeature(
  async () => ({ default: (await import('./CompaniesShowcase')).CompaniesShowcase }),
  SKEL_COMPACT,
  'Loading partner showcase…',
);

/** Lazy-loaded FAQ accordion section. */
export const LazyFaqSection = createLazyFeature(
  async () => ({ default: (await import('./FaqSection')).FaqSection }),
  SKEL_COMPACT,
  'Loading frequently asked questions…',
);

interface SectionDef {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly intro: string;
  readonly variant?: SectionVariant;
  readonly body: ReactNode;
}

const SECTION_MAP: Readonly<Record<string, SectionDef>> = {
  booth: {
    id: 'booth',
    eyebrow: 'Signature Experience',
    title: 'The Speak Booth',
    intro: 'Take the mic for 30 seconds on an impromptu topic and get instant feedback.',
    variant: 'poster',
    body: (
      <>
        <span id="booth-sample" className="disclosure-anchor" aria-hidden="true" />
        <SpeakBooth />
      </>
    ),
  },
  programmes: {
    id: 'programmes',
    eyebrow: '13 Specialised Ecosystems',
    title: 'Explore Programmes',
    intro: 'Filter every InteractUp initiative by track or audience and apply directly.',
    body: (
      <div className="section-stack">
        <ProgramExplorer />
        <DisclosureDrawer
          id="circle"
          aliasIds={['quiz']}
          kicker="3-Question Match"
          title="Find Your Circle"
          teaser="Not sure where to start? Answer three quick questions to get your top three programmes."
          openLabel="Open the quiz →"
        >
          <CircleQuiz />
        </DisclosureDrawer>
      </div>
    ),
  },
  competitions: {
    id: 'competitions',
    eyebrow: 'Open on Unstop',
    title: 'Live Competitions',
    intro:
      'National hackathons, debates, valuation challenges and co-founder tracks open right now.',
    body: (
      <div className="section-stack">
        <LazyCompetitionsStrip />
        <DisclosureDrawer
          id="founders"
          aliasIds={['ladder']}
          kicker="Stage Ladder · Idea → Fund"
          title="From First Idea to Funding Arena"
          teaser="Explore the 4-stage builder path across Connect Circle, Blueprint, Unstop and Start-Up Group."
          openLabel="Open Stage Ladder →"
        >
          <FoundersJourney />
        </DisclosureDrawer>
      </div>
    ),
  },
  colleges: {
    id: 'colleges',
    eyebrow: 'For Colleges & Institutions',
    title: 'Build an Official Campus Chapter',
    intro: 'Bring competitions, live projects, internships and global delegations to your campus.',
    body: <LazyCollegesStepper />,
  },
  partners: {
    id: 'partners',
    eyebrow: 'For Brands & Partners',
    title: 'Partner With InteractUp',
    intro:
      'Pan-India field execution, youth research, campus activations and managed competitions across 45+ chapters.',
    body: <LazyCompaniesShowcase />,
  },
};

const BAND_RHYTHM = [
  'section-band-white',
  'section-band-violet',
  'section-band-white',
  'section-band-emerald',
] as const;
const ACCENT_ROTATION: readonly SectionAccent[] = ['violet', 'emerald', 'crimson'];

/** Renders the ordered inline homepage sections below `#lens`. */
export function OrderedSections({ order }: { readonly order: readonly string[] }): ReactElement {
  const { t } = useUiLang();
  let paperIndex = 0;
  return (
    <>
      {order.map((id, idx) => {
        const sec = SECTION_MAP[id];
        if (!sec) return null;
        const copy = t.sections[sec.id] ?? sec;
        const number = String(idx + FIRST_ORDERED_NUMBER).padStart(2, '0');
        const variant = sec.variant ?? 'paper';
        const bandClass =
          variant === 'paper' ? BAND_RHYTHM[paperIndex++ % BAND_RHYTHM.length] : undefined;
        const accent = ACCENT_ROTATION[idx % ACCENT_ROTATION.length];
        const backdrop =
          sec.id === 'booth' || sec.id === 'programmes' ? (
            <BlurredBgWords section={sec.id} />
          ) : undefined;
        return (
          <Section
            key={sec.id}
            id={sec.id}
            number={number}
            variant={variant}
            accent={accent}
            backdrop={backdrop}
            className={bandClass}
            eyebrow={copy.eyebrow}
            title={copy.title}
            intro={copy.intro}
          >
            {sec.body}
          </Section>
        );
      })}
    </>
  );
}

/** Renders the compact `#lens` audience filter pill strip and student perks disclosure. */
export function LensBand({
  audience,
  setAudience,
}: {
  readonly audience: ReturnType<typeof useAudience>['audience'];
  readonly setAudience: ReturnType<typeof useAudience>['setAudience'];
}): ReactElement {
  const { lang } = useUiLang();
  const hi = lang === 'hi';
  return (
    <section id="lens" className="lens-band" aria-labelledby="lens-heading">
      <div className="container lens-band-inner">
        <AudienceLens audience={audience} onSelect={setAudience} />
        {audience === null || audience === 'student' ? (
          <DisclosureDrawer
            id="member-benefits"
            kicker={hi ? 'छात्रों और सदस्यों के लिए · 100% फ्री' : 'For students & members · 100% Free'}
            title={hi ? 'सदस्य बनने पर आपको क्या मिलता है' : 'What you get as a member'}
            teaser={
              hi
                ? 'साप्ताहिक बोलने का अभ्यास, प्रतियोगिताएं, लाइव प्रोजेक्ट्स, इंटर्नशिप और 4 अन्य लाभ।'
                : 'Weekly speaking practice, competitions, live projects, internships & 4 more free perks.'
            }
            openLabel={hi ? 'सभी 8 लाभ देखें →' : 'See all 8 perks →'}
          >
            <MemberBenefits />
          </DisclosureDrawer>
        ) : null}
      </div>
    </section>
  );
}
