/**
 * @module components/IndiaHubMap
 * Reuses the illuminated Survey of India showpiece {@link IndiaLineMap} in
 * compact mode with Tier-2/3 hubs highlighted for `#companies`.
 */
import type { ReactElement } from 'react';
import { CITIES, OTHER_HUBS_LABEL } from '../content/impact';
import { IndiaLineMap } from './IndiaLineMap';
import { useUiLang } from './useUiLang';

function MapLegend({ hi }: { readonly hi: boolean }): ReactElement {
  return (
    <div className="map-legend">
      <span className="legend-item">
        <span className="legend-swatch legend-city" aria-hidden="true" />
        {hi
          ? `प्रमुख महानगर (${String(CITIES.length)})`
          : `Featured metros (${String(CITIES.length)})`}
      </span>
      <span className="legend-item">
        <span className="legend-swatch legend-hub" aria-hidden="true" />
        {hi ? 'टियर-2/3 हब्स' : OTHER_HUBS_LABEL}
      </span>
    </div>
  );
}

/**
 * Renders the `#companies` Pan-India footprint dark-island card reusing {@link IndiaLineMap}.
 * @returns The map card element.
 */
export function IndiaHubMap(): ReactElement {
  const { lang } = useUiLang();
  const hi = lang === 'hi';
  return (
    <div className="paper-card map-card india-hub-island">
      <div className="map-header">
        <p className="kicker">{hi ? 'पूरे भारत में उपस्थिति' : 'Pan-India Footprint'}</p>
        <h3>{hi ? 'फील्ड एग्जीक्यूशन नेटवर्क' : 'Field Execution Network'}</h3>
        <p className="map-subtitle">
          {hi
            ? 'प्रमुख महानगरों और टियर-2/3 हब्स में लाइव प्रोजेक्ट्स।'
            : `Live projects delivered across major metros and ${OTHER_HUBS_LABEL}.`}
        </p>
      </div>
      <IndiaLineMap compact showTierHubs />
      <MapLegend hi={hi} />
    </div>
  );
}
