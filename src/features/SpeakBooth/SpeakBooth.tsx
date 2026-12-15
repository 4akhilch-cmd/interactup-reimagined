/**
 * @module features/SpeakBooth
 * Signature interactive experience: impromptu speaking prompt, phone-first
 * big mic button, desktop two-column live transcript, and instant coaching.
 */
import { useEffect, useRef, type ReactElement } from 'react';
import { resolveBoothLanguage } from '../../core/booth-lang';
import { useSpeechSession, type SpeechSessionState } from '../../hooks/useSpeechSession';
import { LanguagePicker } from './LanguagePicker';
import { ResultCard } from './ResultCard';
import { SharedCardBanner } from './SharedCardBanner';
import { TimerRing } from './TimerRing';
import { TypedFallback } from './TypedFallback';
import './speak-booth.css';

/** Microphone icon rendered inside the thumb-reachable start button. */
function MicIcon(): ReactElement {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="2" />
      <path d="M5 11a7 7 0 0 0 14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 18v3M9 21h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Renders the right-hand (or stacked on mobile) live transcript box with auto-scroll. */
function LiveTranscriptPanel({ session }: { readonly session: SpeechSessionState }): ReactElement {
  const boxRef = useRef<HTMLParagraphElement | null>(null);
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [session.transcript]);

  const langMeta = resolveBoothLanguage(session.lang);
  const placeholder =
    session.phase === 'recording'
      ? `Listening in ${langMeta.nativeLabel} (${langMeta.code}) — start speaking...`
      : 'Your live transcript appears here as you speak (or switch to typed mode anytime).';

  return (
    <div className="sb-col-right">
      <p className="sb-transcript-title">Live transcript</p>
      <p ref={boxRef} className="sb-live-transcript" aria-live="polite">
        {session.transcript || placeholder}
      </p>
    </div>
  );
}

/** Renders the thumb-reachable mic CTA, permission note and typed fallback toggle. */
function IdleControls({ session }: { readonly session: SpeechSessionState }): ReactElement {
  const micLabel = session.speechSupported ? 'Start 30s mic challenge' : 'Start speaking challenge';
  return (
    <div className="sb-idle-controls">
      <button
        type="button"
        className="sb-mic-btn"
        aria-label={micLabel}
        onClick={session.startVoice}
      >
        <MicIcon />
      </button>
      <p className="sb-mic-caption">{micLabel}</p>
      <p className="sb-perm-note">
        {session.speechSupported
          ? 'Your browser will ask for microphone permission first — all audio stays locally in your browser.'
          : 'Voice works best in Chrome / Edge / Android. Typed mode works in every browser and language.'}
      </p>
      <button type="button" className="sb-btn sb-btn-ghost" onClick={session.openTypedMode}>
        Type instead
      </button>
    </div>
  );
}

/** Renders the active left-column controls for idle, countdown, recording or typing. */
function BoothControls({ session }: { readonly session: SpeechSessionState }): ReactElement {
  if (session.phase === 'countdown') {
    return (
      <div className="sb-countdown-stage" role="status" aria-live="assertive">
        <span className="sb-countdown-num">{session.countdown}</span>
        <p className="sb-muted">Take a breath — your mic goes live on zero.</p>
      </div>
    );
  }
  if (session.phase === 'recording') {
    return (
      <div className="sb-recording-stage">
        <TimerRing
          secondsLeft={session.secondsLeft}
          totalSeconds={session.totalSeconds}
          micLevels={session.micLevels}
        />
        <button type="button" className="sb-btn sb-btn-amber" onClick={session.stopRecording}>
          Finish & score now
        </button>
      </div>
    );
  }
  if (session.phase === 'typing') {
    return (
      <TypedFallback lang={session.lang} onSubmit={session.submitTyped} onCancel={session.reset} />
    );
  }
  return <IdleControls session={session} />;
}

/** Renders the 2-column (desktop) or stacked (phone) prompt + controls + transcript workspace. */
function BoothWorkspace({ session }: { readonly session: SpeechSessionState }): ReactElement {
  const langMeta = resolveBoothLanguage(session.lang);
  const busy = session.phase === 'countdown' || session.phase === 'recording';
  return (
    <div className="sb-workspace">
      <div className="sb-col-left">
        <LanguagePicker value={session.lang} disabled={busy} onChange={session.setLang} />
        <div className="sb-topic-card">
          <div className="sb-topic-meta">
            <span className="sb-category">{session.topic.category}</span>
            <button type="button" className="sb-btn sb-btn-ghost" onClick={session.shuffleTopic}>
              New topic
            </button>
          </div>
          <p className="sb-prompt">{session.topic.prompt}</p>
          {langMeta.code !== 'en-IN' && (
            <p className="sb-answer-in">
              Answer in <span lang={langMeta.htmlLang}>{langMeta.nativeLabel}</span>
            </p>
          )}
        </div>
        <BoothControls session={session} />
      </div>
      <LiveTranscriptPanel session={session} />
    </div>
  );
}

/**
 * Interactive Speak Booth feature with zero required props.
 * @returns The Speak Booth experience.
 */
export function SpeakBooth(): ReactElement {
  const session = useSpeechSession();

  return (
    <div className="sb-shell">
      <SharedCardBanner />
      {session.notice && (
        <p className="sb-notice" role="status">
          {session.notice}
        </p>
      )}
      {session.phase === 'result' && session.score ? (
        <ResultCard
          lang={session.lang}
          topic={session.topic}
          transcript={session.transcript}
          score={session.score}
          onRetry={session.shuffleTopic}
        />
      ) : (
        <BoothWorkspace session={session} />
      )}
      <p className="sb-privacy">
        Your voice never leaves your browser. Only the text of what you said is sent for feedback,
        and nothing is stored.
      </p>
    </div>
  );
}
