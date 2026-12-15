/**
 * @module features/SpeakBooth/DebateDuo
 * Pass-the-phone 2-speaker Debate Duo mode: coin toss for FOR / AGAINST,
 * 45 s openings + 20 s rebuttals in any of the 7 booth languages, and an
 * honest rules-based side-by-side verdict card (never a fake AI judge).
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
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
import { DEBATE_SAMPLE_TURNS } from '../../core/sample-speech';
import { pickRandomTopic } from '../../core/topics';
import { weekTopic } from '../../core/weekly-stage';
import { DebateSetup } from './DebateSetup';
import { TypedFallback } from './TypedFallback';

function winnerText(w: MetricWinner): string {
  if (w === 'for') return 'FOR';
  if (w === 'against') return 'AGAINST';
  return 'Tie';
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

function DebateSideBox(p: {
  readonly label: string;
  readonly score: number;
  readonly stats: string;
}): ReactElement {
  return (
    <div className="sb-duo-side">
      <h4>{p.label}</h4>
      <p className="sb-duo-score">{p.score}/100</p>
      <p className="sb-muted">{p.stats}</p>
    </div>
  );
}

function DebateVerdictCard(p: {
  readonly state: DebateState;
  readonly isSample: boolean;
  readonly onRestart: () => void;
}): ReactElement {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const v = buildDebateVerdict(p.state.records);
  return (
    <div className="sb-mode-card">
      <h3 ref={ref} tabIndex={-1} className="sb-coach-label" role="status" aria-live="polite">
        {p.isSample ? 'Debate Duo verdict · Sample speech' : 'Debate Duo verdict'}
      </h3>
      <p className="sb-muted">Based on pace, fillers and length — never a fake AI judge.</p>
      <div className="sb-duo-verdict-grid">
        <DebateSideBox
          label={`FOR · ${p.state.forSpeaker}`}
          score={v.forAvgScore}
          stats={`${String(v.forWpm)} WPM · ${String(v.forFillers)} fillers · ${String(v.forWords)} words`}
        />
        <DebateSideBox
          label={`AGAINST · ${p.state.againstSpeaker}`}
          score={v.againstAvgScore}
          stats={`${String(v.againstWpm)} WPM · ${String(v.againstFillers)} fillers · ${String(v.againstWords)} words`}
        />
      </div>
      <ul className="sb-duo-callouts">
        <li>Clearer pace: {winnerText(v.clearerPace)}</li>
        <li>Fewer fillers: {winnerText(v.fewerFillers)}</li>
        <li>Higher clarity: {winnerText(v.higherClarity)}</li>
      </ul>
      <button type="button" className="sb-btn sb-btn-primary" onClick={p.onRestart}>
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

function buildSampleDebate(lang: BoothLangCode): DebateState {
  let next = tossDebateSides(
    'Sample Speaker A',
    'Sample Speaker B',
    weekTopic().topic.prompt,
    () => 0.1,
  );
  for (const text of DEBATE_SAMPLE_TURNS) {
    next = beginDebateTurn(next);
    const turn = getCurrentTurn(next);
    next = recordDebateTurn(next, text, turn?.durationSec ?? 30, lang);
  }
  return next;
}

function useDebateController(lang: BoothLangCode) {
  const [state, setState] = useState<DebateState>(() =>
    createDebateState(pickRandomTopic().prompt),
  );
  const [isSample, setIsSample] = useState(false);
  return {
    state,
    isSample,
    reset: (): void => {
      setIsSample(false);
      setState(createDebateState(pickRandomTopic().prompt));
    },
    start: (a: string, b: string, m: string): void => {
      setIsSample(false);
      setState(tossDebateSides(a, b, m));
    },
    runSample: (): void => {
      setIsSample(true);
      setState(buildSampleDebate(lang));
    },
    ready: (): void => {
      setState((s) => beginDebateTurn(s));
    },
    submit: (text: string, sec: number): void => {
      setState((s) => recordDebateTurn(s, text, sec, lang));
    },
  };
}

/** Renders the pass-the-phone Debate Duo mode inside Speak Booth. */
export function DebateDuo({
  lang,
  onLang,
}: {
  readonly lang: BoothLangCode;
  readonly onLang: (code: BoothLangCode) => void;
}): ReactElement {
  const d = useDebateController(lang);
  if (d.state.phase === 'setup') {
    return <DebateSetup lang={lang} onLang={onLang} onStart={d.start} onSample={d.runSample} />;
  }
  if (d.state.phase === 'handoff') return <DebateHandoff state={d.state} onReady={d.ready} />;
  if (d.state.phase === 'verdict') {
    return <DebateVerdictCard state={d.state} isSample={d.isSample} onRestart={d.reset} />;
  }
  return <DebateTurnView state={d.state} lang={lang} onSubmit={d.submit} onCancel={d.reset} />;
}
