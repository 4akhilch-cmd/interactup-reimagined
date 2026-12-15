/**
 * @module features/SpeakBooth/CertificatePanel
 * Offers an honest, printable A4 landscape Speak Booth practice certificate
 * (never stored server-side) with `/verify?c=...` and official LinkedIn Add-to-Profile link.
 */
import { useState, type ReactElement, type SyntheticEvent } from 'react';
import {
  buildLinkedInCertUrl,
  type CertApiResponse,
  type CertificatePayload,
} from '../../core/certificate';
import { toLocalDateKey } from '../../core/stage-ladder';
import { requestPracticeCertificate } from '../../lib/api-client';

/** Props for {@link CertificatePanel}. */
export interface CertificatePanelProps {
  readonly bestScore: number;
  readonly streak: number;
  readonly week?: number | null;
}

function IssuedCertLinks({
  payload,
  cert,
}: {
  readonly payload: CertificatePayload;
  readonly cert: CertApiResponse;
}): ReactElement {
  const verifyUrl = `${window.location.origin}${cert.verifyPath}`;
  const linkedInUrl = buildLinkedInCertUrl(payload, cert.certId, verifyUrl);
  return (
    <div className="sb-actions" role="status">
      <a className="sb-btn sb-btn-amber" href={verifyUrl} target="_blank" rel="noopener noreferrer">
        Open A4 certificate ({cert.verified ? 'Verified' : 'Practice record'})
      </a>
      <a
        className="sb-btn sb-btn-ghost"
        href={linkedInUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Add to LinkedIn
      </a>
    </div>
  );
}

function CertNameForm({
  name,
  busy,
  onName,
  onSubmit,
}: {
  readonly name: string;
  readonly busy: boolean;
  readonly onName: (val: string) => void;
  readonly onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void;
}): ReactElement {
  return (
    <form className="sb-cert-form" onSubmit={onSubmit}>
      <label className="sr-only" htmlFor="sb-cert-name">
        Your name for the practice certificate
      </label>
      <input
        id="sb-cert-name"
        type="text"
        className="sb-cert-input"
        placeholder="Type your name for A4 practice record"
        value={name}
        onChange={(e) => {
          onName(e.target.value);
        }}
      />
      <button
        type="submit"
        className="sb-btn sb-btn-primary"
        disabled={busy || name.trim().length < 2}
      >
        {busy ? 'Generating…' : 'Create practice record'}
      </button>
    </form>
  );
}

/** Renders the practice certificate generator and LinkedIn Add-to-Profile link. */
export function CertificatePanel({
  bestScore,
  streak,
  week = null,
}: CertificatePanelProps): ReactElement {
  const [name, setName] = useState('');
  const [issued, setIssued] = useState<{
    payload: CertificatePayload;
    cert: CertApiResponse;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const clean = name.trim();
    if (clean.length < 2) return;
    const payload: CertificatePayload = {
      name: clean,
      date: toLocalDateKey(),
      score: bestScore,
      streak,
      ...(week ? { week } : {}),
    };
    setBusy(true);
    void requestPracticeCertificate(payload).then((cert) => {
      setIssued({ payload, cert });
      setBusy(false);
    });
  };

  return (
    <div className="sb-cert-box">
      <p className="sb-coach-label">Practice record certificate</p>
      <p className="sb-muted">
        Certifies your speaking practice in the Speak Booth (not an InteractUp programme). Your name
        is never stored on any server.
      </p>
      <CertNameForm name={name} busy={busy} onName={setName} onSubmit={handleSubmit} />
      {issued && <IssuedCertLinks payload={issued.payload} cert={issued.cert} />}
    </div>
  );
}
