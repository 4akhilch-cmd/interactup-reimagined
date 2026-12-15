/**
 * @module components/Section
 * Shared page section wrapper in Paper or Poster treatment, with mono kicker
 * + 1 px ink rule above, Instrument Serif (or Anton on poster) title, and intro.
 */
import type { ReactElement, ReactNode } from 'react';

/** Visual surface for a section: Paper (default) or deep-green Poster band. */
export type SectionVariant = 'paper' | 'poster';

/** Props for {@link Section}. */
export interface SectionProps {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly intro?: string;
  readonly number?: string;
  readonly variant?: SectionVariant;
  readonly className?: string;
  readonly children: ReactNode;
}

/**
 * Renders a landmark section with editorial Paper or Poster styling.
 * @param props Section metadata and body content.
 * @returns The section element.
 */
export function Section({
  id,
  eyebrow,
  title,
  intro,
  number,
  variant = 'paper',
  className,
  children,
}: SectionProps): ReactElement {
  const headingId = `${id}-heading`;
  const baseClass = variant === 'poster' ? 'section poster-band section-poster' : 'section';
  const classes = className ? `${baseClass} ${className}` : baseClass;
  const kickerText = number ? `${number} · ${eyebrow}` : eyebrow;

  return (
    <section id={id} className={classes} aria-labelledby={headingId}>
      <div className="container">
        <div className="section-header">
          <p className={variant === 'poster' ? 'poster-kicker' : 'kicker'}>{kickerText}</p>
          <h2 id={headingId} className="section-title">
            {title}
          </h2>
          {intro ? <p className="section-intro">{intro}</p> : null}
        </div>
        {children}
      </div>
    </section>
  );
}
