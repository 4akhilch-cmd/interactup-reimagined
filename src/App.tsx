/**
 * @module App
 * Root application shell composing Paper navigation, Hero + Poster Band #1,
 * Audience Lens, dynamically ordered sections (with Speak Booth as
 * Poster Band #2), and Footer (with Join CTA as Poster Band #3).
 */
import { lazy, Suspense, useState, type ReactElement, type ReactNode } from 'react';
import {
  AUDIENCE_SECTION_ORDER,
  AudienceLens,
  DEFAULT_SECTION_ORDER,
} from './components/AudienceLens';
import { CollegesStepper } from './components/CollegesStepper';
import { CompaniesShowcase } from './components/CompaniesShowcase';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { FoundersJourney } from './components/FoundersJourney';
import { GuidedTour } from './components/GuidedTour';
import { HeroStage } from './components/HeroStage';
import { MemberBenefits } from './components/MemberBenefits';
import { MobileStickyBar } from './components/MobileStickyBar';
import { NavBar } from './components/NavBar';
import { Section, type SectionVariant } from './components/Section';
import { StageCurtain } from './components/StageCurtain';
import { UiLangProvider, useUiLang } from './components/useUiLang';

const LazyCompetitionsStrip = lazy(() =>
  import('./components/CompetitionsStrip').then((m) => ({ default: m.CompetitionsStrip })),
);
import {
  closeTour,
  createTourState,
  nextTourStep,
  openTour,
  prevTourStep,
  shouldAutoStartTour,
} from './core/tour';
import { CircleQuiz, ProgramExplorer, SpeakBooth } from './features';
import { AudienceProvider, useAudience } from './hooks/useAudience';

const FIRST_ORDERED_NUMBER = 2;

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
    body: <SpeakBooth />,
  },
  programmes: {
    id: 'programmes',
    eyebrow: '13 Specialised Ecosystems',
    title: 'Explore Programmes',
    intro: 'Filter every InteractUp initiative by track or audience and apply directly.',
    body: <ProgramExplorer />,
  },
  circle: {
    id: 'circle',
    eyebrow: '3-Question Match',
    title: 'Find Your Circle',
    intro: 'Answer three quick questions to discover your top three InteractUp programmes.',
    body: <CircleQuiz />,
  },
  competitions: {
    id: 'competitions',
    eyebrow: 'Open on Unstop',
    title: 'Live Competitions',
    intro:
      'National hackathons, debates, valuation challenges and co-founder tracks open right now.',
    body: (
      <Suspense fallback={null}>
        <LazyCompetitionsStrip />
      </Suspense>
    ),
  },
  colleges: {
    id: 'colleges',
    eyebrow: 'For Colleges & Institutions',
    title: 'Build an Official Campus Chapter',
    intro: 'Bring competitions, live projects, internships and global delegations to your campus.',
    body: <CollegesStepper />,
  },
  partners: {
    id: 'partners',
    eyebrow: 'For Brands & Partners',
    title: 'Partner With InteractUp',
    intro:
      'Pan-India field execution, youth research, campus activations and managed competitions across 45+ chapters.',
    body: <CompaniesShowcase />,
  },
  founders: {
    id: 'founders',
    eyebrow: 'For Founders & Communities',
    title: 'From First Idea to Funding Arena',
    intro: 'Build, test, pitch and grow alongside ambitious peers and early-stage builders.',
    body: <FoundersJourney />,
  },
};

function OrderedSections({ order }: { readonly order: readonly string[] }): ReactElement {
  const { t } = useUiLang();
  return (
    <>
      {order.map((id, idx) => {
        const sec = SECTION_MAP[id];
        if (!sec) return null;
        const copy = t.sections[sec.id] ?? sec;
        const number = String(idx + FIRST_ORDERED_NUMBER).padStart(2, '0');
        return (
          <Section
            key={sec.id}
            id={sec.id}
            number={number}
            variant={sec.variant ?? 'paper'}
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

function MainContent({
  audience,
  setAudience,
  order,
  onStartTour,
}: {
  readonly audience: ReturnType<typeof useAudience>['audience'];
  readonly setAudience: ReturnType<typeof useAudience>['setAudience'];
  readonly order: readonly string[];
  readonly onStartTour: () => void;
}): ReactElement {
  const { t } = useUiLang();
  return (
    <main id="main" tabIndex={-1}>
      <HeroStage audience={audience} onStartTour={onStartTour} />
      <Section
        id="lens"
        number="01"
        eyebrow={t.lensEyebrow}
        title={t.lensTitle}
        intro={t.lensIntro}
      >
        <AudienceLens audience={audience} onSelect={setAudience} />
        {audience === null || audience === 'student' ? <MemberBenefits /> : null}
      </Section>
      <OrderedSections order={order} />
      <Section id="faq" number="09" eyebrow={t.faqEyebrow} title={t.faqTitle} intro={t.faqIntro}>
        <FaqSection />
      </Section>
    </main>
  );
}

function AppShell(): ReactElement {
  const { audience, setAudience } = useAudience();
  const [tour, setTour] = useState(() =>
    createTourState(typeof window !== 'undefined' && shouldAutoStartTour(window.location.search)),
  );
  const order = audience ? AUDIENCE_SECTION_ORDER[audience] : DEFAULT_SECTION_ORDER;
  const clearAudience = (): void => {
    setAudience(null);
  };
  const startTour = (): void => {
    setTour(openTour());
  };

  return (
    <>
      <StageCurtain />
      <NavBar audience={audience} onClearAudience={clearAudience} />
      <MainContent
        audience={audience}
        setAudience={setAudience}
        order={order}
        onStartTour={startTour}
      />
      <Footer />
      <MobileStickyBar tourOpen={tour.open} />
      <GuidedTour
        open={tour.open}
        index={tour.index}
        onNext={() => {
          setTour((s) => nextTourStep(s));
        }}
        onPrev={() => {
          setTour((s) => prevTourStep(s));
        }}
        onClose={() => {
          setTour(closeTour());
        }}
      />
    </>
  );
}

/**
 * Renders the InteractUp single-page experience wrapped in {@link AudienceProvider}
 * and {@link UiLangProvider}.
 * @returns The application shell with all anchored sections.
 */
export function App(): ReactElement {
  return (
    <UiLangProvider>
      <AudienceProvider>
        <AppShell />
      </AudienceProvider>
    </UiLangProvider>
  );
}
