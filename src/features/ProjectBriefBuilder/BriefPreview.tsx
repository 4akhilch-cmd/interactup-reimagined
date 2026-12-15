/**
 * @module features/ProjectBriefBuilder/BriefPreview
 * Displays the composed brief message, submits to `POST /api/enquiry`, and
 * provides the WhatsApp deep-link ("Send on WhatsApp to finish") and copy action.
 */
import { useEffect, useState, type ReactElement } from 'react';
import { buildBriefMessage, buildWhatsAppBriefUrl, type ProjectBrief } from '../../core/brief';
import { submitEnquiry } from '../../lib/api-client';

/** Props for {@link BriefPreview}. */
export interface BriefPreviewProps {
  readonly brief: ProjectBrief;
}

/** Dispatches the company brief to `POST /api/enquiry` and returns status + wa.me link. */
function useBriefEnquiry(brief: ProjectBrief, message: string): { note: string; whatsapp: string } {
  const [note, setNote] = useState('Sending brief to InteractUp inbox…');
  const [whatsapp, setWhatsapp] = useState(() => buildWhatsAppBriefUrl(brief));

  useEffect(() => {
    let active = true;
    void submitEnquiry({
      kind: 'company',
      name: brief.contactName,
      email: 'brief@interactup.in',
      org: brief.companyName,
      city: brief.cities.join(', '),
      trackId: brief.projectTrackId,
      message,
    }).then((res) => {
      if (!active) return;
      if (res.whatsapp) setWhatsapp(res.whatsapp);
      setNote(
        res.ok && res.delivered
          ? 'Brief received by our team! You can also continue on WhatsApp.'
          : 'Brief ready — send on WhatsApp to finish.',
      );
    });
    return () => {
      active = false;
    };
  }, [brief, message]);

  return { note, whatsapp };
}

/**
 * Renders the formatted WhatsApp brief preview, inbox submission status, and actions.
 * @param props - Validated project brief.
 * @returns Preview card with enquiry status, WhatsApp link and copy button.
 */
export function BriefPreview({ brief }: BriefPreviewProps): ReactElement {
  const [copied, setCopied] = useState(false);
  const message = buildBriefMessage(brief);
  const { note, whatsapp } = useBriefEnquiry(brief, message);

  const handleCopy = (): void => {
    const clipboard = navigator.clipboard as Clipboard | undefined;
    if (!clipboard) return;
    void clipboard.writeText(message).then(
      () => {
        setCopied(true);
      },
      () => {
        setCopied(false);
      },
    );
  };

  return (
    <div className="pbb-preview" aria-live="polite">
      <p className="pbb-sub" role="status">
        {note}
      </p>
      <pre className="pbb-preview-text">{message}</pre>
      <div className="pbb-actions">
        <a className="pbb-btn pbb-btn-wa" href={whatsapp} target="_blank" rel="noopener noreferrer">
          Send brief on WhatsApp
        </a>
        <button type="button" className="pbb-btn pbb-btn-copy" onClick={handleCopy}>
          {copied ? 'Brief copied!' : 'Copy brief'}
        </button>
      </div>
    </div>
  );
}
