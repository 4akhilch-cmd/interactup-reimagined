/**
 * @module components/Section
 * Shared page section wrapper in Paper or Poster treatment, with mono kicker
 * + 1 px ink rule above, Montserrat (or Montserrat 800 on poster) title, and intro.
 */
import type { ReactElement, ReactNode } from 'react';

/** Visual surface for a section: Paper (default) or deep-green Poster band. */
export type SectionVariant = 'paper' | 'poster';

/** Rotating accent colour for the section header index chip. */
export type SectionAccent = 'violet' | 'emerald' | 'crimson';

/** Props for {@link Section}. */
export interface SectionProps {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly intro?: string;
  readonly number?: string;
  readonly variant?: SectionVariant;
  readonly accent?: SectionAccent;
  readonly backdrop?: ReactNode;
  readonly className?: string;
  readonly children: ReactNode;
}

function SectionKicker({
  variant,
  number,
  accent,
  eyebrow,
}: {
  readonly variant: SectionVariant;
  readonly number?: string;
  readonly accent?: SectionAccent;
  readonly eyebrow: string;
}): ReactElement {
  const cls = variant === 'poster' ? 'poster-kicker' : 'kicker';
  if (number && accent) {
    return (
      <p className={cls}>
        <span className={`section-index-chip section-chip-${accent}`}>{number}</span>
        <span>{eyebrow}</span>
      </p>
    );
  }
  return <p className={cls}>{number ? `${number} · ${eyebrow}` : eyebrow}</p>;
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
  accent,
  backdrop,
  className,
  children,
}: SectionProps): ReactElement {
  const headingId = `${id}-heading`;
  const baseClass = variant === 'poster' ? 'section poster-band section-poster' : 'section';
  const classes = className ? `${baseClass} ${className}` : baseClass;

  return (
    <section id={id} className={classes} aria-labelledby={headingId}>
      {backdrop}
      <div className="container">
        <div className="section-header">
          <SectionKicker variant={variant} number={number} accent={accent} eyebrow={eyebrow} />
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
