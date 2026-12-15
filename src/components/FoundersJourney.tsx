/**
 * @module components/FoundersJourney
 * Renders `#founders` as a compact 4-step strip on phone / 4-column editorial
 * path on desktop (Idea -> Test -> Pitch -> Fund) backed by `PROGRAMS` and `COMPETITIONS`.
 */
import type { ReactElement } from 'react';
import { COMPETITIONS, PROGRAMS } from '../content/programs';
import { Reveal } from './Reveal';

const EXTERNAL_TARGET = '_blank';
const EXTERNAL_REL = 'noopener noreferrer';

interface JourneyMilestone {
  readonly stage: string;
  readonly name: string;
  readonly kicker: string;
  readonly summary: string;
  readonly ctaLabel: string;
  readonly href: string;
}

function fromProgram(stage: string, id: string, ctaLabel: string): JourneyMilestone | null {
  const prog = PROGRAMS.find((p) => p.id === id);
  if (!prog) return null;
  return {
    stage,
    name: prog.name,
    kicker: prog.kicker,
    summary: prog.summary,
    ctaLabel,
    href: prog.cta.href,
  };
}

function buildMilestones(): readonly JourneyMilestone[] {
  const cofounder = COMPETITIONS[0];
  const pitch: JourneyMilestone | null = cofounder
    ? {
        stage: 'Pitch',
        name: cofounder.name,
        kicker: cofounder.tag,
        summary: cofounder.summary,
        ctaLabel: 'Register on Unstop',
        href: cofounder.href,
      }
    : null;

  return [
    fromProgram('Idea', 'connect-circle', 'Join Connect Circle'),
    fromProgram('Test', 'blueprint', 'Apply to Blueprint'),
    pitch,
    fromProgram('Fund', 'startup-group', 'Join Start-Up Group'),
  ].filter((item): item is JourneyMilestone => item !== null);
}

const MILESTONES = buildMilestones();

function MilestoneCard({
  item,
  index,
}: {
  readonly item: JourneyMilestone;
  readonly index: number;
}): ReactElement {
  return (
    <li className="paper-card journey-card">
      <div className="journey-top">
        <span className="card-index">
          {String(index + 1).padStart(2, '0')} · {item.stage}
        </span>
        <span className="journey-kicker">{item.kicker}</span>
      </div>
      <h3 className="journey-title">{item.name}</h3>
      <p className="journey-summary">{item.summary}</p>
      <a
        className="link-underlined journey-cta"
        href={item.href}
        target={EXTERNAL_TARGET}
        rel={EXTERNAL_REL}
      >
        {item.ctaLabel} →
      </a>
    </li>
  );
}

/**
 * Renders the `#founders` Idea -> Test -> Pitch -> Fund journey path.
 * @returns The founders journey list.
 */
export function FoundersJourney(): ReactElement {
  return (
    <Reveal>
      <ol className="journey-grid" aria-label="Founder journey from Idea to Fund">
        {MILESTONES.map((item, idx) => (
          <MilestoneCard key={item.stage} item={item} index={idx} />
        ))}
      </ol>
    </Reveal>
  );
}
