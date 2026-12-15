/**
 * @module features/CampusEnquiry
 * Short "Bring InteractUp to your campus" form for colleges backed by
 * `POST /api/enquiry` with automatic WhatsApp fallback when webhook is off.
 */
import { useState, type ReactElement, type SyntheticEvent } from 'react';
import { buildEnquiryWhatsAppUrl, EnquiryRequestSchema } from '../../core/enquiry';
import { recordLocalEnquiry } from '../../core/local-enquiries';
import { submitEnquiry } from '../../lib/api-client';
import './campus-enquiry.css';

interface CampusFormValues {
  readonly name: string;
  readonly email: string;
  readonly org: string;
  readonly city: string;
  readonly message: string;
  readonly website: string;
}

const INITIAL: CampusFormValues = {
  name: '',
  email: '',
  org: '',
  city: '',
  message: '',
  website: '',
};

interface SubmitStatus {
  readonly kind: 'idle' | 'submitting' | 'done' | 'error';
  readonly text: string;
  readonly delivered?: boolean;
  readonly whatsapp?: string;
}

interface CampusFieldSpec {
  readonly key: 'name' | 'email' | 'org' | 'city';
  readonly id: string;
  readonly label: string;
  readonly type: 'text' | 'email';
  readonly placeholder: string;
}

const CAMPUS_FIELDS: readonly CampusFieldSpec[] = [
  {
    key: 'name',
    id: 'ce-name',
    label: 'Your name',
    type: 'text',
    placeholder: 'e.g. Dr. Meera Nair',
  },
  {
    key: 'email',
    id: 'ce-email',
    label: 'Campus email',
    type: 'email',
    placeholder: 'you@college.edu.in',
  },
  {
    key: 'org',
    id: 'ce-org',
    label: 'College / institution',
    type: 'text',
    placeholder: "e.g. St. Xavier's College",
  },
  { key: 'city', id: 'ce-city', label: 'City', type: 'text', placeholder: 'e.g. Pune' },
];

async function sendCampusForm(values: CampusFormValues): Promise<SubmitStatus> {
  const checked = EnquiryRequestSchema.safeParse({ ...values, kind: 'college' });
  if (!checked.success) {
    return {
      kind: 'error',
      text: checked.error.issues[0]?.message ?? 'Please fill all required fields.',
    };
  }
  recordLocalEnquiry({
    type: 'college',
    name: checked.data.name,
    org: checked.data.org ?? '',
    city: checked.data.city ?? '',
    trackId: '',
    message: checked.data.message,
  });
  const res = await submitEnquiry(checked.data);
  const whatsapp = res.whatsapp ?? buildEnquiryWhatsAppUrl(checked.data);
  const delivered = Boolean(res.ok && res.delivered);
  const text = delivered
    ? 'Campus chapter enquiry received! Our partnerships team will reach out shortly.'
    : 'Your brief is ready — send on WhatsApp to finish instantly.';
  return { kind: 'done', text, delivered, whatsapp };
}

function CampusGridInputs({
  values,
  onField,
}: {
  readonly values: CampusFormValues;
  readonly onField: (key: keyof CampusFormValues, val: string) => void;
}): ReactElement {
  return (
    <div className="ce-grid">
      {CAMPUS_FIELDS.map((f) => (
        <div key={f.id} className="ce-field">
          <label className="ce-label" htmlFor={f.id}>
            {f.label}
          </label>
          <input
            id={f.id}
            type={f.type}
            className="ce-input"
            value={values[f.key]}
            placeholder={f.placeholder}
            onChange={(e) => {
              onField(f.key, e.target.value);
            }}
          />
        </div>
      ))}
    </div>
  );
}

function CampusExtraFields({
  values,
  onField,
}: {
  readonly values: CampusFormValues;
  readonly onField: (key: keyof CampusFormValues, val: string) => void;
}): ReactElement {
  return (
    <>
      <div className="ce-field">
        <label className="ce-label" htmlFor="ce-msg">
          What would you like to launch?
        </label>
        <textarea
          id="ce-msg"
          className="ce-input"
          rows={3}
          value={values.message}
          placeholder="Campus chapter, speaking showcase, or live projects…"
          onChange={(e) => {
            onField('message', e.target.value);
          }}
        />
      </div>
      <div className="ce-hp" aria-hidden="true">
        <label htmlFor="ce-website">Website</label>
        <input
          id="ce-website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => {
            onField('website', e.target.value);
          }}
        />
      </div>
    </>
  );
}

function CampusStatusBox({ status }: { readonly status: SubmitStatus }): ReactElement | null {
  if (status.kind === 'idle') return null;
  return (
    <div className="ce-status" role="status" aria-live="polite">
      <p className={status.kind === 'error' ? 'ce-error' : 'ce-status-text'}>{status.text}</p>
      {status.whatsapp && (
        <a
          className="ce-btn ce-btn-secondary"
          href={status.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
        >
          {status.delivered ? 'Chat now on WhatsApp' : 'Send on WhatsApp to finish'}
        </a>
      )}
    </div>
  );
}

/**
 * Interactive "Bring InteractUp to your campus" form with zero required props.
 * @returns The campus enquiry widget.
 */
export function CampusEnquiry(): ReactElement {
  const [values, setValues] = useState<CampusFormValues>(INITIAL);
  const [status, setStatus] = useState<SubmitStatus>({ kind: 'idle', text: '' });
  const setField = (key: keyof CampusFormValues, val: string): void => {
    setValues((prev) => ({ ...prev, [key]: val }));
  };
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setStatus({ kind: 'submitting', text: 'Sending enquiry…' });
    void sendCampusForm(values).then(setStatus);
  };

  return (
    <div className="ce-shell">
      <div>
        <h3 className="ce-heading">Bring InteractUp to your campus</h3>
        <p className="ce-sub">Start an official chapter in under a minute — no forms maze.</p>
      </div>
      <form className="ce-form" onSubmit={handleSubmit} noValidate>
        <CampusGridInputs values={values} onField={setField} />
        <CampusExtraFields values={values} onField={setField} />
        <button type="submit" className="ce-btn" disabled={status.kind === 'submitting'}>
          {status.kind === 'submitting' ? 'Sending…' : 'Request a campus chapter'}
        </button>
      </form>
      <CampusStatusBox status={status} />
    </div>
  );
}
