/**
 * @module components/IndiaHubMap
 * Reuses the official Survey of India {@link IndiaLineMap} in compact mode with
 * Tier-2/3 hubs highlighted for `#companies`.
 */
import type { ReactElement } from 'react';
import { CITIES, OTHER_HUBS_LABEL } from '../content/impact';
import { IndiaLineMap } from './IndiaLineMap';

function MapLegend(): ReactElement {
  return (
    <div className="map-legend">
      <span className="legend-item">
        <span className="legend-swatch legend-city" aria-hidden="true" />
        Featured metros ({CITIES.length})
      </span>
      <span className="legend-item">
        <span className="legend-swatch legend-hub" aria-hidden="true" />
        {OTHER_HUBS_LABEL}
      </span>
    </div>
  );
}

/**
 * Renders the `#companies` Pan-India footprint card reusing {@link IndiaLineMap}.
 * @returns The map card element.
 */
export function IndiaHubMap(): ReactElement {
  return (
    <div className="paper-card map-card">
      <div className="map-header">
        <p className="kicker">Pan-India Footprint</p>
        <h3>Field Execution Network</h3>
        <p className="map-subtitle">
          Live projects delivered across major metros and {OTHER_HUBS_LABEL}.
        </p>
      </div>
      <IndiaLineMap compact showTierHubs />
      <MapLegend />
    </div>
  );
}
