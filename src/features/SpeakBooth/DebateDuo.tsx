/**
 * @module features/SpeakBooth/DebateDuo
 * Pass-the-phone 2-speaker Debate Duo mode: coin toss for FOR / AGAINST,
 * 45 s openings + 20 s rebuttals in any of the 7 booth languages, and an
 * honest rules-based side-by-side verdict card (never a fake AI judge).
 */
import { useState, type ReactElement } from 'react';
import type { BoothLangCode } from '../../core/booth-lang';
import {
  beginDebateTurn,
  buildDebateVerdict,
  createDebateState,
  getActiveSpeakerName,
  getCurrentTurn,
  recordDebateTurn,
  tossDebateSides,
  type DebateState,
  type MetricWinner,
} from '../../core/debate';
import { pickRandomTopic } from '../../core/topics';
import { LanguagePicker } from './LanguagePicker';
import { TypedFallback } from './TypedFallback';

function winnerText(w: MetricWinner): string {
  if (w === 'for') return 'FOR';
  if (w === 'against') return 'AGAINST';
  return 'Tie';
}

function DebateNameFields({
  nameA,
  nameB,
  onNameA,
  onNameB,
}: {
  readonly nameA: string;
  readonly nameB: string;
  readonly onNameA: (v: string) => void;
  readonly onNameB: (v: string) => void;
}): ReactElement {
  return (
    <div className="sb-duo-inputs">
      <label className="sb-field-label">
        Speaker 1
        <input
          type="text"
          className="sb-cert-input"
          value={nameA}
          onChange={(e) => {
            onNameA(e.target.value);
          }}
        />
      </label>
      <label className="sb-field-label">
        Speaker 2
        <input
          type="text"
          className="sb-cert-input"
          value={nameB}
          onChange={(e) => {
            onNameB(e.target.value);
          }}
        />
      </label>
    </div>
  );
}

function DebateMotionRow({
  motion,
  onMotion,
  onStart,
}: {
  readonly motion: string;
  readonly onMotion: (v: string) => void;
  readonly onStart: () => void;
}): ReactElement {
  return (
    <>
      <label className="sb-field-label">
        Debate motion
        <input
          type="text"
          className="sb-cert-input"
          value={motion}
          onChange={(e) => {
            onMotion(e.target.value);
          }}
        />
      </label>
      <div className="sb-actions">
        <button type="button" className="sb-btn sb-btn-primary" onClick={onStart}>
          Toss coin &amp; assign sides
        </button>
        <button
          type="button"
          className="sb-btn sb-btn-ghost"
          onClick={() => {
            onMotion(pickRandomTopic().prompt);
          }}
        >
          Shuffle motion
        </button>
      </div>
    </>
  );
}

function DebateSetup({
  lang,
  onLang,
  onStart,
}: {
  readonly lang: BoothLangCode;
  readonly onLang: (code: BoothLangCode) => void;
  readonly onStart: (a: string, b: string, motion: string) => void;
}): ReactElement {
  const [nameA, setNameA] = useState('Aarav');
  const [nameB, setNameB] = useState('Riya');
  const [motion, setMotion] = useState(() => pickRandomTopic().prompt);
  return (
    <div className="sb-mode-card">
      <LanguagePicker value={lang} disabled={false} onChange={onLang} />
      <DebateNameFields nameA={nameA} nameB={nameB} onNameA={setNameA} onNameB={setNameB} />
      <DebateMotionRow
        motion={motion}
        onMotion={setMotion}
        onStart={() => {
          onStart(nameA, nameB, motion);
        }}
      />
    </div>
  );
}

function DebateHandoff({
  state,
  onReady,
}: {
  readonly state: DebateState;
  readonly onReady: () => void;
}): ReactElement {
  const turn = getCurrentTurn(state);
  const speaker = getActiveSpeakerName(state);
  return (
    <div className="sb-mode-card" role="status" aria-live="polite">
      <p className="sb-coach-label">Pass the phone · {turn?.label}</p>
      <h3 className="sb-handoff-title">Hand the phone to {speaker}</h3>
      <p className="sb-prompt">&ldquo;{state.motion}&rdquo;</p>
      <p className="sb-muted">
        FOR: <strong>{state.forSpeaker}</strong> · AGAINST: <strong>{state.againstSpeaker}</strong>
      </p>
      <button type="button" className="sb-btn sb-btn-amber" onClick={onReady}>
        I&apos;m {speaker} — start {turn?.durationSec}s turn
      </button>
    </div>
  );
}

function DebateVerdictCard({
  state,
  onRestart,
}: {
  readonly state: DebateState;
  readonly onRestart: () => void;
}): ReactElement {
  const verdict = buildDebateVerdict(state.records);
  return (
    <div className="sb-mode-card" role="status" aria-live="polite">
      <p className="sb-coach-label">Debate Duo verdict</p>
      <p className="sb-muted">Based on pace, fillers and length — never a fake AI judge.</p>
      <div className="sb-duo-verdict-grid">
        <div className="sb-duo-side">
          <h4>FOR · {state.forSpeaker}</h4>
          <p className="sb-duo-score">{verdict.forAvgScore}/100</p>
          <p className="sb-muted">
            {verdict.forWpm} WPM · {verdict.forFillers} fillers · {verdict.forWords} words
          </p>
        </div>
        <div className="sb-duo-side">
          <h4>AGAINST · {state.againstSpeaker}</h4>
          <p className="sb-duo-score">{verdict.againstAvgScore}/100</p>
          <p className="sb-muted">
            {verdict.againstWpm} WPM · {verdict.againstFillers} fillers · {verdict.againstWords}{' '}
            words
          </p>
        </div>
      </div>
      <ul className="sb-duo-callouts">
        <li>Clearer pace: {winnerText(verdict.clearerPace)}</li>
        <li>Fewer fillers: {winnerText(verdict.fewerFillers)}</li>
        <li>Higher clarity: {winnerText(verdict.higherClarity)}</li>
      </ul>
      <button type="button" className="sb-btn sb-btn-primary" onClick={onRestart}>
        New Debate Duo
      </button>
    </div>
  );
}

function DebateTurnView({
  state,
  lang,
  onSubmit,
  onCancel,
}: {
  readonly state: DebateState;
  readonly lang: BoothLangCode;
  readonly onSubmit: (text: string, sec: number) => void;
  readonly onCancel: () => void;
}): ReactElement {
  const turn = getCurrentTurn(state);
  const speaker = getActiveSpeakerName(state);
  return (
    <div className="sb-mode-card">
      <p className="sb-coach-label">
        {turn?.label} · {speaker}
      </p>
      <p className="sb-prompt">&ldquo;{state.motion}&rdquo;</p>
      <TypedFallback
        lang={lang}
        onSubmit={(text) => {
          onSubmit(text, turn?.durationSec ?? 45);
        }}
        onCancel={onCancel}
      />
    </div>
  );
}

/** Renders the pass-the-phone Debate Duo mode inside Speak Booth. */
export function DebateDuo({
  lang,
  onLang,
}: {
  readonly lang: BoothLangCode;
  readonly onLang: (code: BoothLangCode) => void;
}): ReactElement {
  const [state, setState] = useState<DebateState>(() =>
    createDebateState(pickRandomTopic().prompt),
  );
  const reset = (): void => {
    setState(createDebateState(pickRandomTopic().prompt));
  };
  const start = (a: string, b: string, m: string): void => {
    setState(tossDebateSides(a, b, m));
  };
  const ready = (): void => {
    setState((s) => beginDebateTurn(s));
  };
  const submit = (text: string, sec: number): void => {
    setState((s) => recordDebateTurn(s, text, sec, lang));
  };
  if (state.phase === 'setup') return <DebateSetup lang={lang} onLang={onLang} onStart={start} />;
  if (state.phase === 'handoff') return <DebateHandoff state={state} onReady={ready} />;
  if (state.phase === 'verdict') return <DebateVerdictCard state={state} onRestart={reset} />;
  return <DebateTurnView state={state} lang={lang} onSubmit={submit} onCancel={reset} />;
}
