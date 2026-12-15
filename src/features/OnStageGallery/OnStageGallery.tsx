/**
 * @module features/OnStageGallery
 * Compact horizontal snap-scrolling proof strip of real InteractUp event posters
 * downloaded from `https://interactup.in/assets/gallery/` (480w WebP, lazy-loaded).
 */
import type { ReactElement } from 'react';
import { ON_STAGE_POSTERS } from '../../core/on-stage-data';
import { DraggableGallery } from '../../effects/DraggableGallery';
import './on-stage-gallery.css';

/** Renders the horizontal "On stage — real InteractUp events" poster strip. */
export function OnStageGallery(): ReactElement {
  return (
    <div className="osg-section" aria-label="On stage — real InteractUp events">
      <div className="osg-head">
        <h3 className="osg-title">On stage — real InteractUp events</h3>
        <p className="osg-source">Source: interactup.in/assets/gallery, 15 Dec 2026</p>
      </div>
      <DraggableGallery total={ON_STAGE_POSTERS.length} />
      <div className="osg-track" role="region" aria-label="InteractUp event posters" tabIndex={0}>
        {ON_STAGE_POSTERS.map((poster) => (
          <figure key={poster.id} className="osg-card">
            <div className="osg-frame">
              <img
                className="osg-img"
                src={poster.src}
                width={poster.width}
                height={poster.height}
                alt={poster.alt}
                loading="lazy"
                decoding="async"
              />
            </div>
            <figcaption className="osg-cap">
              <strong className="osg-cap-title">{poster.title}</strong>
              <span className="osg-cap-meta">{poster.meta}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
