/**
 * @module components/CollegesStepper
 * Interactive campus chapter benefits: one-open-at-a-time accordion (`aria-expanded`)
 * on phone, side-by-side keyboard-navigable stepper on desktop, plus campus CTAs.
 */
import { useRef, useState, type KeyboardEvent, type ReactElement, type RefObject } from 'react';
import { CAMPUS_BENEFITS, type CampusBenefit } from '../content/impact';
import { LINKS } from '../content/links';
import { CampusEnquiry } from '../features';
import { DisclosureDrawer } from './DisclosureDrawer';
import { Reveal } from './Reveal';

function buildChapterKitHref(kit: {
  readonly college: string;
  readonly city: string;
  readonly lead: string;
}): string {
  const params = new URLSearchParams();
  if (kit.college.trim()) params.set('college', kit.college.trim());
  if (kit.city.trim()) params.set('city', kit.city.trim());
  if (kit.lead.trim()) params.set('lead', kit.lead.trim());
  const qs = params.toString();
  return qs ? `/chapter-kit?${qs}` : '/chapter-kit';
}

const EXTERNAL_TARGET = '_blank';
const EXTERNAL_REL = 'noopener noreferrer';

function stepperDelta(key: string): number {
  if (key === 'ArrowRight' || key === 'ArrowDown') return 1;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return -1;
  return 0;
}

function StepDetailPanel({
  benefit,
  index,
  total,
  onStep,
}: {
  readonly benefit: CampusBenefit;
  readonly index: number;
  readonly total: number;
  readonly onStep: (delta: number) => void;
}): ReactElement {
  const stepLabel = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  const stepPrev = (): void => {
    onStep(-1);
  };
  const stepNext = (): void => {
    onStep(1);
  };
  return (
    <div className="paper-card stepper-panel" aria-live="polite">
      <div className="stepper-panel-body">
        <p className="card-index">Benefit {stepLabel}</p>
        <h3 className="stepper-title">{benefit.title}</h3>
        <p className="stepper-summary">{benefit.summary}</p>
      </div>
      <div className="stepper-controls">
        <button type="button" className="btn btn-outline" onClick={stepPrev}>
          ← Previous
        </button>
        <button type="button" className="btn btn-outline" onClick={stepNext}>
          Next →
        </button>
      </div>
    </div>
  );
}

interface AccordionListProps {
  readonly activeIndex: number;
  readonly itemRefs: RefObject<(HTMLButtonElement | null)[]>;
  readonly onSelect: (index: number) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

function BenefitAccordionRow({
  benefit,
  idx,
  open,
  setRef,
  onSelect,
  onKeyDown,
}: {
  readonly benefit: CampusBenefit;
  readonly idx: number;
  readonly open: boolean;
  readonly setRef: (el: HTMLButtonElement | null) => void;
  readonly onSelect: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}): ReactElement {
  const panelId = `college-acc-panel-${String(idx)}`;
  return (
    <div className={open ? 'stepper-item stepper-item-open' : 'stepper-item'}>
      <button
        ref={setRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className={open ? 'stepper-tab stepper-tab-active' : 'stepper-tab'}
        onClick={onSelect}
        onKeyDown={onKeyDown}
      >
        <span className="stepper-num">{String(idx + 1).padStart(2, '0')}</span>
        <span className="stepper-label">{benefit.title}</span>
        <span className="stepper-caret" aria-hidden="true">
          {open ? '−' : '+'}
        </span>
      </button>
      <div id={panelId} className="stepper-mobile-body" hidden={!open}>
        <p>{benefit.summary}</p>
      </div>
    </div>
  );
}

function BenefitAccordionList({
  activeIndex,
  itemRefs,
  onSelect,
  onKeyDown,
}: AccordionListProps): ReactElement {
  return (
    <div className="stepper-list">
      {CAMPUS_BENEFITS.map((benefit, idx) => (
        <BenefitAccordionRow
          key={benefit.title}
          benefit={benefit}
          idx={idx}
          open={idx === activeIndex}
          setRef={(el) => {
            itemRefs.current[idx] = el;
          }}
          onSelect={() => {
            onSelect(idx);
          }}
          onKeyDown={onKeyDown}
        />
      ))}
    </div>
  );
}

const KIT_FIELDS = [
  { key: 'college', label: 'Starter kit college name', placeholder: 'College name' },
  { key: 'city', label: 'Starter kit city', placeholder: 'City' },
  { key: 'lead', label: 'Starter kit lead name', placeholder: 'Chapter lead name' },
] as const;

function StarterKitLauncher(): ReactElement {
  const [kit, setKit] = useState({ college: '', city: '', lead: '' });
  return (
    <div className="paper-card" aria-label="Campus Chapter Starter Kit">
      <p className="card-index">Printable A4 Noticeboard Poster + QR</p>
      <div className="ce-grid">
        {KIT_FIELDS.map((f) => (
          <input
            key={f.key}
            type="text"
            className="ce-input"
            aria-label={f.label}
            placeholder={f.placeholder}
            value={kit[f.key]}
            onChange={(e) => {
              setKit((prev) => ({ ...prev, [f.key]: e.target.value }));
            }}
          />
        ))}
        <a className="btn btn-ink" href={buildChapterKitHref(kit)}>
          Get the starter kit →
        </a>
      </div>
    </div>
  );
}

function CollegeDrawers(): ReactElement {
  return (
    <DisclosureDrawer
      id="starter-kit"
      aliasIds={['campus-enquiry']}
      kicker="Printable A4 Poster + Direct Enquiry"
      title="Chapter Starter Kit &amp; Campus Enquiry"
      teaser="Print an A4 noticeboard poster with QR or send an enquiry for your faculty advisor."
      openLabel="Open chapter kit & enquiry →"
    >
      <div className="section-stack">
        <StarterKitLauncher />
        <CampusEnquiry />
      </div>
    </DisclosureDrawer>
  );
}

function CollegeCtas(): ReactElement {
  return (
    <>
      <div className="college-ctas">
        <a
          className="btn btn-ink"
          href={LINKS.whatsappTeam}
          target={EXTERNAL_TARGET}
          rel={EXTERNAL_REL}
        >
          Start a chapter on your campus
        </a>
        <a
          className="link-underlined"
          href={LINKS.immersionNewDelhi}
          target={EXTERNAL_TARGET}
          rel={EXTERNAL_REL}
        >
          New Delhi Immersion Edition →
        </a>
      </div>
      <CollegeDrawers />
    </>
  );
}

/**
 * Renders the `#colleges` chapter benefits (accordion on phone, stepper on desktop).
 * @returns The colleges layout.
 */
export function CollegesStepper(): ReactElement {
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const total = CAMPUS_BENEFITS.length;
  const activeBenefit = CAMPUS_BENEFITS[activeIndex] ?? CAMPUS_BENEFITS[0];

  const moveBy = (delta: number): void => {
    const next = (activeIndex + delta + total) % total;
    setActiveIndex(next);
    itemRefs.current[next]?.focus();
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const delta = stepperDelta(event.key);
    if (delta === 0) return;
    event.preventDefault();
    moveBy(delta);
  };

  return (
    <Reveal className="colleges-wrap">
      <div className="stepper-layout">
        <BenefitAccordionList
          activeIndex={activeIndex}
          itemRefs={itemRefs}
          onSelect={setActiveIndex}
          onKeyDown={onTabKey}
        />
        {activeBenefit ? (
          <StepDetailPanel
            benefit={activeBenefit}
            index={activeIndex}
            total={total}
            onStep={moveBy}
          />
        ) : null}
      </div>
      <CollegeCtas />
    </Reveal>
  );
}
