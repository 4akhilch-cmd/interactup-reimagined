/**
 * @module features/SpeakBooth/DebateSetup
 * Setup form for Debate Duo: language picker, speaker names, motion input,
 * coin-toss CTA, and one-tap mic-free sample debate trigger.
 */
import { useState, type ReactElement } from 'react';
import type { BoothLangCode } from '../../core/booth-lang';
import { pickRandomTopic } from '../../core/topics';
import { LanguagePicker } from './LanguagePicker';

function DebateNameFields(p: {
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
          value={p.nameA}
          onChange={(e) => {
            p.onNameA(e.target.value);
          }}
        />
      </label>
      <label className="sb-field-label">
        Speaker 2
        <input
          type="text"
          className="sb-cert-input"
          value={p.nameB}
          onChange={(e) => {
            p.onNameB(e.target.value);
          }}
        />
      </label>
    </div>
  );
}

function SetupActions({
  onStart,
  onSample,
  onShuffle,
}: {
  readonly onStart: () => void;
  readonly onSample: () => void;
  readonly onShuffle: () => void;
}): ReactElement {
  return (
    <div className="sb-actions">
      <button type="button" className="sb-btn sb-btn-primary" onClick={onStart}>
        Toss coin &amp; assign sides
      </button>
      <button type="button" className="sb-btn sb-btn-amber" onClick={onSample}>
        No mic? Try a sample debate
      </button>
      <button type="button" className="sb-btn sb-btn-ghost" onClick={onShuffle}>
        Shuffle motion
      </button>
    </div>
  );
}

/** Renders the Debate Duo setup card with coin-toss and mic-free sample actions. */
export function DebateSetup(p: {
  readonly lang: BoothLangCode;
  readonly onLang: (code: BoothLangCode) => void;
  readonly onStart: (a: string, b: string, motion: string) => void;
  readonly onSample: () => void;
}): ReactElement {
  const [nameA, setNameA] = useState('Aarav');
  const [nameB, setNameB] = useState('Riya');
  const [motion, setMotion] = useState(() => pickRandomTopic().prompt);
  return (
    <div className="sb-mode-card">
      <LanguagePicker value={p.lang} disabled={false} onChange={p.onLang} />
      <DebateNameFields nameA={nameA} nameB={nameB} onNameA={setNameA} onNameB={setNameB} />
      <label className="sb-field-label">
        Debate motion
        <input
          type="text"
          className="sb-cert-input"
          value={motion}
          onChange={(e) => {
            setMotion(e.target.value);
          }}
        />
      </label>
      <SetupActions
        onStart={() => {
          p.onStart(nameA, nameB, motion);
        }}
        onSample={p.onSample}
        onShuffle={() => {
          setMotion(pickRandomTopic().prompt);
        }}
      />
    </div>
  );
}
