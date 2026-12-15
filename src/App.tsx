/**
 * @module App
 * Root application shell composing Paper navigation, Hero + Poster Band #1,
 * compact Audience Lens pill strip, dynamically ordered inline sections,
 * FAQ, and Footer (Poster Band #3).
 */
import { useEffect, useState, type ReactElement } from 'react';
import { LazyFaqSection, LensBand, OrderedSections } from './components/AppSections';
import { AUDIENCE_SECTION_ORDER, DEFAULT_SECTION_ORDER } from './components/AudienceLens';
import { Footer } from './components/Footer';
import { GuidedTour } from './components/GuidedTour';
import { HeroStage } from './components/HeroStage';
import { MobileStickyBar } from './components/MobileStickyBar';
import { NavBar } from './components/NavBar';
import { Section } from './components/Section';
import { UiLangProvider, useUiLang } from './components/useUiLang';
import {
  closeTour,
  createTourState,
  nextTourStep,
  openTour,
  prevTourStep,
  shouldAutoStartTour,
} from './core/tour';
import { AudienceProvider, useAudience } from './hooks/useAudience';

const FIRST_ORDERED_NUMBER = 2;

function useTourControls(): {
  readonly tour: ReturnType<typeof createTourState>;
  readonly start: () => void;
  readonly next: () => void;
  readonly prev: () => void;
  readonly close: () => void;
} {
  const [tour, setTour] = useState(() =>
    createTourState(typeof window !== 'undefined' && shouldAutoStartTour(window.location.search)),
  );
  return {
    tour,
    start: () => {
      setTour(openTour());
    },
    next: () => {
      setTour((s) => nextTourStep(s));
    },
    prev: () => {
      setTour((s) => prevTourStep(s));
    },
    close: () => {
      setTour(closeTour());
    },
  };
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
  const faqNum = String(order.length + FIRST_ORDERED_NUMBER).padStart(2, '0');
  return (
    <main id="main" tabIndex={-1}>
      <HeroStage audience={audience} onStartTour={onStartTour} />
      <LensBand audience={audience} setAudience={setAudience} />
      <OrderedSections order={order} />
      <Section
        id="faq"
        number={faqNum}
        eyebrow={t.faqEyebrow}
        title={t.faqTitle}
        intro={t.faqIntro}
      >
        <LazyFaqSection />
      </Section>
    </main>
  );
}

const HASH_PARENT_SECTION: Readonly<Record<string, string>> = {
  'campus-enquiry': 'colleges',
  'starter-kit': 'colleges',
  brief: 'partners',
  'brief-builder-anchor': 'partners',
  quiz: 'programmes',
  circle: 'programmes',
  founders: 'competitions',
  ladder: 'competitions',
  'booth-sample': 'booth',
};

function useDeepLinkScroll(): void {
  useEffect(() => {
    const jump = (): void => {
      const hash = window.location.hash.replace(/^#/, '');
      const parentId = HASH_PARENT_SECTION[hash];
      if (!parentId) return;
      const parent = document.getElementById(parentId);
      if (parent && typeof parent.scrollIntoView === 'function') {
        parent.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      window.dispatchEvent(new CustomEvent('iu:open-disclosure', { detail: hash }));
    };
    jump();
    window.addEventListener('hashchange', jump);
    return () => {
      window.removeEventListener('hashchange', jump);
    };
  }, []);
}

function AppShell(): ReactElement {
  const { audience, setAudience } = useAudience();
  const { tour, start, next, prev, close } = useTourControls();
  useDeepLinkScroll();
  const order = audience ? AUDIENCE_SECTION_ORDER[audience] : DEFAULT_SECTION_ORDER;
  const reset = (): void => {
    setAudience(null);
  };

  return (
    <>
      <NavBar audience={audience} onClearAudience={reset} />
      <MainContent
        audience={audience}
        setAudience={setAudience}
        order={order}
        onStartTour={start}
      />
      <Footer />
      <MobileStickyBar tourOpen={tour.open} />
      {tour.open ? (
        <GuidedTour
          open={tour.open}
          index={tour.index}
          onNext={next}
          onPrev={prev}
          onClose={close}
        />
      ) : null}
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
