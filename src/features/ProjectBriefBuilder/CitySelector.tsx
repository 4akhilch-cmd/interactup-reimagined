/**
 * @module features/ProjectBriefBuilder/CitySelector
 * Multi-select city pills sourced from `CITIES` + `OTHER_HUBS_LABEL`.
 */
import type { ReactElement } from 'react';
import { CITY_CHOICES } from '../../core/brief';

/** Props for {@link CitySelector}. */
export interface CitySelectorProps {
  readonly selected: readonly string[];
  readonly error?: string;
  readonly onToggle: (city: string) => void;
}

/**
 * Renders an accessible multi-select group of Indian operating cities and Tier-2/3 hubs.
 * @param props - Selected cities, optional error text and toggle handler.
 * @returns The city selector fieldset.
 */
export function CitySelector({ selected, error, onToggle }: CitySelectorProps): ReactElement {
  return (
    <fieldset className="pbb-fieldset">
      <legend className="pbb-label">Target cities</legend>
      <div className="pbb-cities">
        {CITY_CHOICES.map((city) => {
          const active = selected.includes(city);
          return (
            <button
              key={city}
              type="button"
              className="pbb-city-pill"
              aria-pressed={active}
              onClick={() => {
                onToggle(city);
              }}
            >
              {city}
            </button>
          );
        })}
      </div>
      {error && (
        <p className="pbb-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
