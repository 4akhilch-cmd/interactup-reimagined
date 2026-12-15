/**
 * @module features/SpeakBooth/SpeechInsights
 * Renders the 30-second pace timeline (5-s windows, 120-160 WPM shaded target band),
 * pause markers (> 1.5 s), and "vs your last attempt" deltas.
 */
import type { ReactElement } from 'react';
import {
  buildPaceTimeline,
  computeAttemptDeltas,
  detectPauseMarkers,
  formatSignedDelta,
  type AttemptDeltas,
  type PaceWindow,
  type PauseMarker,
} from '../../core/speech-insights';
import type { SpeechScore, TranscriptSegment } from '../../core/speech-score';
import type { LadderEntry } from '../../core/stage-ladder';

/** Props for {@link SpeechInsights}. */
export interface SpeechInsightsProps {
  readonly timeline: readonly PaceWindow[];
  readonly pauses: readonly PauseMarker[];
  readonly deltas: AttemptDeltas | null;
}

const CHART_W = 360;
const CHART_H = 110;
const MAX_WPM = 220;

function yForWpm(wpm: number): number {
  const clamped = Math.max(0, Math.min(MAX_WPM, wpm));
  return Math.round(CHART_H - 18 - (clamped / MAX_WPM) * (CHART_H - 28));
}

function PaceBar({
  win,
  idx,
  slotW,
}: {
  readonly win: PaceWindow;
  readonly idx: number;
  readonly slotW: number;
}): ReactElement {
  const y = yForWpm(win.wpm);
  const x = idx * slotW + 10;
  const w = slotW - 20;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={Math.max(2, CHART_H - 18 - y)}
        rx="2"
        className="sb-pace-bar"
      />
      <text x={x + w / 2} y={CHART_H - 4} textAnchor="middle" className="sb-pace-axis">
        {win.label}
      </text>
    </g>
  );
}

function PaceChartSvg({
  timeline,
  pauses,
}: {
  readonly timeline: readonly PaceWindow[];
  readonly pauses: readonly PauseMarker[];
}): ReactElement {
  const yTop = yForWpm(160);
  const yBot = yForWpm(120);
  const slotW = CHART_W / timeline.length;
  return (
    <svg
      className="sb-pace-svg"
      viewBox={`0 0 ${String(CHART_W)} ${String(CHART_H)}`}
      role="img"
      aria-label="30-second speaking pace timeline with 120 to 160 WPM target band"
    >
      <rect x="0" y={yTop} width={CHART_W} height={yBot - yTop} className="sb-pace-band" />
      {timeline.map((win, idx) => (
        <PaceBar key={win.label} win={win} idx={idx} slotW={slotW} />
      ))}
      {pauses.map((p) => (
        <circle
          key={`${String(p.atSec)}-${String(p.durationSec)}`}
          cx={Math.min(CHART_W - 6, Math.max(6, (p.atSec / 30) * CHART_W))}
          cy="10"
          r="4"
          className="sb-pause-dot"
        />
      ))}
    </svg>
  );
}

function formatPauseSummary(pauses: readonly PauseMarker[]): string {
  if (pauses.length === 0) return 'No pauses longer than 1.5 s detected.';
  const parts = pauses.map((p) => `${p.durationSec.toFixed(1)}s at ${p.atSec.toFixed(1)}s`);
  return `Pauses > 1.5 s detected: ${parts.join(', ')}.`;
}

/** Computes timeline, pauses and vs-last deltas from a Speak Booth score and previous attempt. */
export function buildInsightsProps(
  score: SpeechScore,
  previous: LadderEntry | null,
): SpeechInsightsProps {
  const durationSec = score.wpm > 0 ? Math.max(1, (score.wordCount / score.wpm) * 60) : 30;
  const timeline = buildPaceTimeline(score.wordCount, durationSec);
  const pauses =
    score.longestPauseSeconds > 1.5
      ? detectPauseMarkers([0, score.longestPauseSeconds + 0.01])
      : [];
  const deltas = computeAttemptDeltas(
    { score: score.overall, wpm: score.wpm, fillers: score.fillerCount },
    previous,
  );
  return { timeline, pauses, deltas };
}

/** Displays the pace timeline SVG, pause markers (> 1.5s), and attempt deltas. */
export function SpeechInsights({ timeline, pauses, deltas }: SpeechInsightsProps): ReactElement {
  return (
    <div className="sb-insights" aria-label="Deep speech insights">
      <div className="sb-insights-head">
        <p className="sb-coach-label">30-second pace timeline (target 120–160 WPM)</p>
        {deltas && (
          <p className="sb-deltas">
            vs last: <strong>{formatSignedDelta(deltas.scoreDelta)}</strong> score ·{' '}
            <strong>{formatSignedDelta(deltas.wpmDelta)}</strong> WPM
            {deltas.fillerDelta !== null && (
              <>
                {' '}
                · <strong>{formatSignedDelta(deltas.fillerDelta)}</strong> fillers
              </>
            )}
          </p>
        )}
      </div>
      <PaceChartSvg timeline={timeline} pauses={pauses} />
      <p className="sb-muted">{formatPauseSummary(pauses)}</p>
    </div>
  );
}

/** Renders the spoken or typed transcript with filler cues highlighted. */
export function TranscriptPreview({
  segments,
}: {
  readonly segments: readonly TranscriptSegment[];
}): ReactElement | null {
  if (segments.length === 0) return null;
  return (
    <p className="sb-transcript-box">
      {segments.map((seg, idx) =>
        seg.isFiller ? (
          <mark key={idx} className="sb-filler">
            {seg.text}
          </mark>
        ) : (
          <span key={idx}>{seg.text}</span>
        ),
      )}
    </p>
  );
}
