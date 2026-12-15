/**
 * @module features/ProjectBriefBuilder
 * Interactive company project-brief builder validated with Zod and sent via WhatsApp.
 */
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
  type SyntheticEvent,
} from 'react';
import { PROJECT_TRACKS } from '../../content/impact';
import {
  validateProjectBrief,
  type BriefFieldErrors,
  type ProjectBrief,
  type ProjectBriefInput,
} from '../../core/brief';
import { BriefFields } from './BriefFields';
import { BriefPreview } from './BriefPreview';
import { CitySelector } from './CitySelector';
import './project-brief.css';

const INITIAL_FORM: ProjectBriefInput = {
  companyName: '',
  projectTrackId: 'mystery',
  cities: ['Delhi NCR'],
  locations: '10',
  timeline: 'Within 2 weeks',
  contactName: '',
};

interface BuilderState {
  readonly form: ProjectBriefInput;
  readonly errors: BriefFieldErrors;
  readonly validated: ProjectBrief | null;
}

const INITIAL_STATE: BuilderState = { form: INITIAL_FORM, errors: {}, validated: null };
const VALID_TRACK_IDS = new Set(PROJECT_TRACKS.map((t) => t.id));

function toggleCityItem(cities: readonly string[], city: string): readonly string[] {
  return cities.includes(city) ? cities.filter((c) => c !== city) : [...cities, city];
}

function submitBuilderState(prev: BuilderState): BuilderState {
  const res = validateProjectBrief(prev.form);
  return res.ok
    ? { ...prev, errors: {}, validated: res.data }
    : { ...prev, errors: res.errors, validated: null };
}

/** Listens for `iu:select-track` events from the Companies carousel and selects the track. */
function useTrackSelectionListener(
  onSelectTrack: (trackId: string) => void,
  companyRef: RefObject<HTMLInputElement | null>,
): void {
  useEffect(() => {
    const handler = (event: Event): void => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (typeof detail !== 'string' || !VALID_TRACK_IDS.has(detail)) return;
      onSelectTrack(detail);
      companyRef.current?.focus();
    };
    window.addEventListener('iu:select-track', handler);
    return () => {
      window.removeEventListener('iu:select-track', handler);
    };
  }, [onSelectTrack, companyRef]);
}

/** Manages Project Brief Builder state and `iu:select-track` event sync. */
function useBriefBuilderState(companyRef: RefObject<HTMLInputElement | null>) {
  const [state, setState] = useState<BuilderState>(INITIAL_STATE);
  const update = <K extends keyof ProjectBriefInput>(key: K, val: ProjectBriefInput[K]): void => {
    setState((prev) => ({
      form: { ...prev.form, [key]: val },
      errors: { ...prev.errors, [key]: undefined },
      validated: null,
    }));
  };
  useTrackSelectionListener((trackId) => {
    update('projectTrackId', trackId);
  }, companyRef);
  const submit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setState(submitBuilderState);
  };
  return { state, update, submit };
}

/**
 * Interactive Project Brief Builder for companies, with zero required props.
 * @returns The brief builder form and WhatsApp preview.
 */
export function ProjectBriefBuilder(): ReactElement {
  const companyRef = useRef<HTMLInputElement | null>(null);
  const { state, update, submit } = useBriefBuilderState(companyRef);

  return (
    <div className="pbb-shell">
      <div>
        <h3 className="pbb-heading">Build a live-project brief</h3>
        <p className="pbb-sub">
          Compose a structured brief and send it straight to the InteractUp team on WhatsApp.
        </p>
      </div>
      <form className="pbb-form" onSubmit={submit} noValidate>
        <BriefFields
          form={state.form}
          errors={state.errors}
          companyRef={companyRef}
          onField={update}
        />
        <CitySelector
          selected={state.form.cities}
          error={state.errors.cities}
          onToggle={(city) => {
            update('cities', toggleCityItem(state.form.cities, city));
          }}
        />
        <div className="pbb-actions">
          <button type="submit" className="pbb-btn pbb-btn-submit">
            Generate WhatsApp brief
          </button>
        </div>
      </form>
      {state.validated && <BriefPreview brief={state.validated} />}
    </div>
  );
}
