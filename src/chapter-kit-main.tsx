/**
 * @module chapter-kit-main
 * Standalone React entry for `/chapter-kit.html` rendering the printable A4
 * Campus Chapter Starter Kit poster with a live client-side SVG QR code.
 */
import '@fontsource/anton/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/inter-tight/latin-400.css';
import '@fontsource/inter-tight/latin-600.css';
import '@fontsource/inter-tight/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import { StrictMode, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { TAGLINE } from './content/impact';
import { LINKS } from './content/links';
import {
  buildChapterWhatsAppInvite,
  buildQrMatrix,
  getPosterBenefits,
  parseChapterKitParams,
} from './core/chapter-kit';
import './styles/chapter-kit.css';

const QR_QUIET = 4;

function QrSvg({ url }: { readonly url: string }): ReactElement {
  const matrix = buildQrMatrix(url);
  const size = matrix.length + QR_QUIET * 2;
  return (
    <svg
      className="ck-qr-svg"
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      role="img"
      aria-label={`QR code linking to ${url}`}
    >
      <rect width={size} height={size} fill="#fffdf8" />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${String(r)}-${String(c)}`}
              x={c + QR_QUIET}
              y={r + QR_QUIET}
              width={1}
              height={1}
              fill="#141414"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

function ChapterKitToolbar({
  copied,
  onCopy,
}: {
  readonly copied: boolean;
  readonly onCopy: () => void;
}): ReactElement {
  return (
    <div className="ck-toolbar no-print">
      <a className="ck-btn ck-btn-outline" href="/#colleges">
        ← Back to InteractUp
      </a>
      <div className="ck-toolbar-actions">
        <button type="button" className="ck-btn ck-btn-outline" onClick={onCopy}>
          {copied ? 'WhatsApp invite copied!' : 'Copy WhatsApp invite'}
        </button>
        <button
          type="button"
          className="ck-btn ck-btn-ink"
          onClick={() => {
            window.print();
          }}
        >
          Print / Save A4 PDF
        </button>
      </div>
    </div>
  );
}

function ChapterKitPoster({
  college,
  city,
  lead,
}: {
  readonly college: string;
  readonly city: string;
  readonly lead: string;
}): ReactElement {
  const benefits = getPosterBenefits();
  return (
    <main className="ck-sheet" aria-label="Printable A4 Campus Chapter Poster">
      <header className="ck-banner">
        <p className="ck-kicker">InteractUp Campus Chapter — launching soon</p>
        <h1 className="ck-college">{college}</h1>
        <p className="ck-city">{city} · 100% Free Global Community</p>
      </header>
      <blockquote className="ck-motto">&ldquo;{TAGLINE}&rdquo;</blockquote>
      <section className="ck-benefits" aria-label="Member benefits">
        <h2 className="ck-sec-head">What members unlock — free</h2>
        <ol className="ck-benefit-list">
          {benefits.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ol>
      </section>
      <footer className="ck-footer">
        <div className="ck-qr-wrap">
          <QrSvg url={LINKS.memberSignupForm} />
        </div>
        <div className="ck-cta-copy">
          <p className="ck-scan-title">Scan to join free</p>
          <p className="ck-scan-url">{LINKS.memberSignupForm}</p>
          <p className="ck-lead">Campus coordinator: {lead}</p>
          <p className="ck-meta">6,000+ members · 45+ campus chapters · 13 ecosystems</p>
        </div>
      </footer>
    </main>
  );
}

function ChapterKitPage(): ReactElement {
  const params = parseChapterKitParams(window.location.search);
  const [copied, setCopied] = useState(false);
  const handleCopy = (): void => {
    const msg = buildChapterWhatsAppInvite(params);
    void navigator.clipboard
      .writeText(msg)
      .then(() => {
        setCopied(true);
      })
      .catch(() => undefined);
  };
  return (
    <div className="ck-page">
      <ChapterKitToolbar copied={copied} onCopy={handleCopy} />
      <ChapterKitPoster college={params.college} city={params.city} lead={params.lead} />
    </div>
  );
}

const rootEl = document.getElementById('chapter-kit-root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ChapterKitPage />
    </StrictMode>,
  );
}
