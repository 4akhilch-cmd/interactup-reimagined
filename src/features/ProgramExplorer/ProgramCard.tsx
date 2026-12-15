/**
 * @module features/ProgramExplorer/ProgramCard
 * Single animated programme card with initiative illustration header and real apply URL.
 */
import { motion } from 'motion/react';
import type { ReactElement } from 'react';
import type { Program } from '../../content/programs';
import { AUDIENCE_LABELS, getTrackLabel } from '../../core/filter-programs';
import { getProgramPhoto } from '../../core/program-media';

/** Props for {@link ProgramCard}. */
export interface ProgramCardProps {
  readonly program: Program;
  readonly animateLayout: boolean;
}

/** Renders the 640w initiative illustration or a stage-gradient header when none exists. */
function CardMedia({ program }: { readonly program: Program }): ReactElement {
  const photo = getProgramPhoto(program.id);
  if (photo) {
    return (
      <div className="pe-card-media">
        <img
          className="pe-card-img"
          src={photo.src640}
          width={photo.width}
          height={photo.height}
          alt={photo.alt}
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }
  return (
    <div className="pe-card-media pe-card-gradient" aria-hidden="true">
      <span className="pe-card-gradient-label">{program.kicker}</span>
    </div>
  );
}

/**
 * Renders one InteractUp programme card with visual header, audience tags and external apply CTA.
 * @param props - Programme data and layout animation flag.
 * @returns The programme card element.
 */
export function ProgramCard({ program, animateLayout }: ProgramCardProps): ReactElement {
  return (
    <motion.article layout={animateLayout} className="pe-card">
      <CardMedia program={program} />
      <div className="pe-card-body">
        <span className="pe-card-track">{getTrackLabel(program.track)}</span>
        <div>
          <h3 className="pe-card-title">
            <a className="pe-card-title-link" href={`/programmes/${program.id}.html`}>
              {program.name}
            </a>
          </h3>
          <p className="pe-card-kicker">{program.kicker}</p>
        </div>
        <p className="pe-card-summary">{program.summary}</p>
        <div className="pe-card-foot">
          <div className="pe-audiences">
            {program.audiences.map((aud) => (
              <span key={aud} className="pe-tag">
                {AUDIENCE_LABELS[aud]}
              </span>
            ))}
          </div>
          <a
            className="pe-cta"
            href={program.cta.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${program.cta.label} for ${program.name}`}
          >
            {program.cta.label}
          </a>
        </div>
      </div>
    </motion.article>
  );
}
