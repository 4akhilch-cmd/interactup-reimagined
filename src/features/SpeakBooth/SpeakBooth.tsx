/**
 * @module features/SpeakBooth
 * Signature interactive experience: impromptu speaking prompt, phone-first
 * big mic button, desktop two-column live transcript, and instant coaching.
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useUiLang } from '../../components/useUiLang';
import { BOOTH_CHROME } from '../../content/i18n-extra';
import { resolveBoothLanguage } from '../../core/booth-lang';
import { useSpeechSession, type SpeechSessionState } from '../../hooks/useSpeechSession';
import { DebateDuo } from './DebateDuo';
import { LanguagePicker } from './LanguagePicker';
import { MockInterview } from './MockInterview';
import { ResultCard } from './ResultCard';
import { SharedCardBanner } from './SharedCardBanner';
import { TimerRing } from './TimerRing';
import { TypedFallback } from './TypedFallback';
import { WeeklyStageCard } from './WeeklyStageCard';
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
  const { lang } = useUiLang();
  const chrome = BOOTH_CHROME[lang];
  const boxRef = useRef<HTMLParagraphElement | null>(null);
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [session.transcript]);

  const langMeta = resolveBoothLanguage(session.lang);
  const placeholder =
    session.phase === 'recording'
      ? `Listening in ${langMeta.nativeLabel} (${langMeta.code}) — start speaking...`
      : chrome.transcriptPlaceholder;

  return (
    <div className="sb-col-right">
      <p className="sb-transcript-title">{chrome.liveTranscript}</p>
      <p ref={boxRef} className="sb-live-transcript" aria-live="polite">
        {session.transcript || placeholder}
      </p>
    </div>
  );
}

/** Renders the thumb-reachable mic CTA, permission note and typed fallback toggle. */
function IdleControls({ session }: { readonly session: SpeechSessionState }): ReactElement {
  const { lang } = useUiLang();
  const chrome = BOOTH_CHROME[lang];
  const micLabel = session.speechSupported ? chrome.startMic : chrome.startChallenge;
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
        {chrome.typeInstead}
      </button>
    </div>
  );
}

/** Renders the active left-column controls for idle, countdown, recording or typing. */
function BoothControls({ session }: { readonly session: SpeechSessionState }): ReactElement {
  const { lang } = useUiLang();
  const chrome = BOOTH_CHROME[lang];
  if (session.phase === 'countdown') {
    return (
      <div className="sb-countdown-stage" role="status" aria-live="polite">
        <span className="sb-countdown-num">{session.countdown}</span>
        <p className="sb-muted">{chrome.countdownHint}</p>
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
          {chrome.finishScore}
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
  const { lang } = useUiLang();
  const chrome = BOOTH_CHROME[lang];
  const langMeta = resolveBoothLanguage(session.lang);
  const busy = session.phase === 'countdown' || session.phase === 'recording';
  return (
    <div className="sb-workspace">
      <div className="sb-col-left">
        <LanguagePicker value={session.lang} disabled={busy} onChange={session.setLang} />
        <div className="sb-topic-card">
          <div className="sb-topic-meta">
            <span className="sb-category">
              {session.weeklyStageWeek
                ? `Week ${String(session.weeklyStageWeek)} stage · ${session.topic.category}`
                : session.topic.category}
            </span>
            <button type="button" className="sb-btn sb-btn-ghost" onClick={session.shuffleTopic}>
              {chrome.newTopic}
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

type BoothMode = 'solo' | 'debate' | 'interview';

const BOOTH_MODES: readonly { readonly id: BoothMode; readonly label: string }[] = [
  { id: 'solo', label: 'Solo 30 s' },
  { id: 'debate', label: 'Debate Duo' },
  { id: 'interview', label: 'Mock Interview' },
];

function ModeTabs({
  mode,
  onChange,
}: {
  readonly mode: BoothMode;
  readonly onChange: (next: BoothMode) => void;
}): ReactElement {
  const onKey = (idx: number, key: string): void => {
    if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;
    const step = key === 'ArrowRight' ? 1 : -1;
    const next = BOOTH_MODES[(idx + step + BOOTH_MODES.length) % BOOTH_MODES.length];
    if (next) onChange(next.id);
  };
  return (
    <div className="sb-mode-tabs" role="tablist" aria-label="Speak Booth practice modes">
      {BOOTH_MODES.map((m, idx) => (
        <button
          key={m.id}
          id={`sb-tab-${m.id}`}
          type="button"
          role="tab"
          aria-selected={mode === m.id}
          aria-controls="sb-tabpanel"
          tabIndex={mode === m.id ? 0 : -1}
          className={mode === m.id ? 'sb-lang-btn sb-lang-btn-active' : 'sb-lang-btn'}
          onClick={() => {
            onChange(m.id);
          }}
          onKeyDown={(e) => {
            onKey(idx, e.key);
          }}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}

function renderModeBody(mode: BoothMode, session: SpeechSessionState): ReactElement {
  if (mode === 'debate') return <DebateDuo lang={session.lang} onLang={session.setLang} />;
  if (mode === 'interview') return <MockInterview lang={session.lang} />;
  if (session.phase === 'result' && session.score) {
    return (
      <ResultCard
        lang={session.lang}
        topic={session.topic}
        weeklyStageWeek={session.weeklyStageWeek}
        transcript={session.transcript}
        score={session.score}
        onRetry={session.shuffleTopic}
      />
    );
  }
  return <BoothWorkspace session={session} />;
}

/**
 * Interactive Speak Booth feature with zero required props.
 * @returns The Speak Booth experience.
 */
export function SpeakBooth(): ReactElement {
  const { lang } = useUiLang();
  const chrome = BOOTH_CHROME[lang];
  const session = useSpeechSession();
  const [mode, setMode] = useState<BoothMode>('solo');

  return (
    <div className="sb-shell">
      <SharedCardBanner />
      <WeeklyStageCard
        activeWeek={mode === 'solo' ? session.weeklyStageWeek : null}
        onTakeStage={(topic, weekNumber) => {
          setMode('solo');
          session.selectWeeklyStage(topic, weekNumber);
        }}
      />
      <ModeTabs mode={mode} onChange={setMode} />
      {session.notice && (
        <p className="sb-notice" role="status">
          {session.notice}
        </p>
      )}
      <div id="sb-tabpanel" role="tabpanel" aria-labelledby={`sb-tab-${mode}`}>
        {renderModeBody(mode, session)}
      </div>
      <p className="sb-privacy">{chrome.privacy}</p>
    </div>
  );
}
