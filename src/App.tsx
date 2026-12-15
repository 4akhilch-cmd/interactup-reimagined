/**
 * @module App
 * Root application shell composing Paper navigation, Hero + Poster Band #1,
 * Audience Lens, dynamically ordered sections (with Speak Booth as
 * Poster Band #2), and Footer (with Join CTA as Poster Band #3).
 */
import type { ReactElement, ReactNode } from 'react';
import {
  AUDIENCE_SECTION_ORDER,
  AudienceLens,
  DEFAULT_SECTION_ORDER,
} from './components/AudienceLens';
import { CollegesStepper } from './components/CollegesStepper';
import { CompaniesShowcase } from './components/CompaniesShowcase';
import { CompetitionsStrip } from './components/CompetitionsStrip';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { FoundersJourney } from './components/FoundersJourney';
import { HeroStage } from './components/HeroStage';
import { MemberBenefits } from './components/MemberBenefits';
import { MobileStickyBar } from './components/MobileStickyBar';
import { NavBar } from './components/NavBar';
import { Section, type SectionVariant } from './components/Section';
import { StageCurtain } from './components/StageCurtain';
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
    body: <CompetitionsStrip />,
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
  return (
    <>
      {order.map((id, idx) => {
        const sec = SECTION_MAP[id];
        if (!sec) return null;
        const number = String(idx + FIRST_ORDERED_NUMBER).padStart(2, '0');
        return (
          <Section
            key={sec.id}
            id={sec.id}
            number={number}
            variant={sec.variant ?? 'paper'}
            eyebrow={sec.eyebrow}
            title={sec.title}
            intro={sec.intro}
          >
            {sec.body}
          </Section>
        );
      })}
    </>
  );
}

function AppShell(): ReactElement {
  const { audience, setAudience } = useAudience();
  const order = audience ? AUDIENCE_SECTION_ORDER[audience] : DEFAULT_SECTION_ORDER;

  return (
    <>
      <StageCurtain />
      <NavBar
        audience={audience}
        onClearAudience={() => {
          setAudience(null);
        }}
      />
      <main id="main" tabIndex={-1}>
        <HeroStage audience={audience} />
        <Section
          id="lens"
          number="01"
          eyebrow="Choose your path"
          title="Who are you?"
          intro="Pick your role to tailor the page around what matters most to you."
        >
          <AudienceLens audience={audience} onSelect={setAudience} />
          {audience === null || audience === 'student' ? <MemberBenefits /> : null}
        </Section>
        <OrderedSections order={order} />
        <Section
          id="faq"
          number="09"
          eyebrow="Common Questions"
          title="Asked often"
          intro="Direct answers from InteractUp's real community guidelines, programmes and partnership process."
        >
          <FaqSection />
        </Section>
      </main>
      <Footer />
      <MobileStickyBar />
    </>
  );
}

/**
 * Renders the InteractUp single-page experience wrapped in {@link AudienceProvider}.
 * @returns The application shell with all anchored sections.
 */
export function App(): ReactElement {
  return (
    <AudienceProvider>
      <AppShell />
    </AudienceProvider>
  );
}
