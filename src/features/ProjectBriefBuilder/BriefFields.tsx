/**
 * @module features/ProjectBriefBuilder/BriefFields
 * Reusable labelled input and select field grid for the Project Brief Builder.
 */
import type { ReactElement, RefObject } from 'react';
import { PROJECT_TRACKS } from '../../content/impact';
import { TIMELINE_OPTIONS, type BriefFieldErrors, type ProjectBriefInput } from '../../core/brief';

const TRACK_OPTIONS = PROJECT_TRACKS.map((t) => ({ value: t.id, label: t.name }));
const TIMELINE_CHOICES = TIMELINE_OPTIONS.map((t) => ({ value: t, label: t }));

interface TextFieldSpec {
  readonly key: 'companyName' | 'locations' | 'contactName';
  readonly id: string;
  readonly label: string;
  readonly type: 'text' | 'number';
  readonly inputMode?: 'numeric' | 'text';
  readonly autoComplete?: string;
  readonly placeholder?: string;
}

const TEXT_FIELDS: readonly TextFieldSpec[] = [
  {
    key: 'companyName',
    id: 'pbb-company',
    label: 'Company or brand name',
    type: 'text',
    autoComplete: 'organization',
    placeholder: 'e.g. Bharat Retail Co.',
  },
  {
    key: 'locations',
    id: 'pbb-locations',
    label: 'Number of locations',
    type: 'number',
    inputMode: 'numeric',
  },
  {
    key: 'contactName',
    id: 'pbb-contact',
    label: 'Your name',
    type: 'text',
    autoComplete: 'name',
    placeholder: 'e.g. Priya Sharma',
  },
];

interface TextFieldProps {
  readonly spec: TextFieldSpec;
  readonly value: string;
  readonly error?: string;
  readonly inputRef?: RefObject<HTMLInputElement | null>;
  readonly onChange: (val: string) => void;
}

/** Renders one labelled text or number input with inline error. */
function TextField({ spec, value, error, inputRef, onChange }: TextFieldProps): ReactElement {
  const errId = `${spec.id}-err`;
  return (
    <div className="pbb-field">
      <label className="pbb-label" htmlFor={spec.id}>
        {spec.label}
      </label>
      <input
        ref={inputRef}
        id={spec.id}
        type={spec.type}
        inputMode={spec.inputMode}
        autoComplete={spec.autoComplete}
        className="pbb-input"
        value={value}
        placeholder={spec.placeholder}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errId : undefined}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      />
      {error && (
        <p id={errId} className="pbb-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface SelectFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly onChange: (val: string) => void;
}

/** Renders a labelled select dropdown. */
function SelectField({ id, label, value, options, onChange }: SelectFieldProps): ReactElement {
  return (
    <div className="pbb-field">
      <label className="pbb-label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="pbb-input"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Props for {@link BriefFields}. */
export interface BriefFieldsProps {
  readonly form: ProjectBriefInput;
  readonly errors: BriefFieldErrors;
  readonly companyRef: RefObject<HTMLInputElement | null>;
  readonly onField: <K extends keyof ProjectBriefInput>(key: K, val: ProjectBriefInput[K]) => void;
}

/**
 * Renders the 5 primary brief inputs in a responsive grid.
 * @param props - Current form values, errors, company input ref and update handler.
 * @returns The form field grid.
 */
export function BriefFields({ form, errors, companyRef, onField }: BriefFieldsProps): ReactElement {
  return (
    <div className="pbb-grid">
      {TEXT_FIELDS.map((spec) => (
        <TextField
          key={spec.id}
          spec={spec}
          value={form[spec.key]}
          error={errors[spec.key]}
          inputRef={spec.key === 'companyName' ? companyRef : undefined}
          onChange={(v) => {
            onField(spec.key, v);
          }}
        />
      ))}
      <SelectField
        id="pbb-track"
        label="Project type"
        value={form.projectTrackId}
        options={TRACK_OPTIONS}
        onChange={(v) => {
          onField('projectTrackId', v);
        }}
      />
      <SelectField
        id="pbb-timeline"
        label="Target timeline"
        value={form.timeline}
        options={TIMELINE_CHOICES}
        onChange={(v) => {
          onField('timeline', v);
        }}
      />
    </div>
  );
}
