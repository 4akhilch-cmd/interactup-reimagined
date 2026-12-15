/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildPaceTimeline,
  computeAttemptDeltas,
  detectPauseMarkers,
  formatSignedDelta,
} from '../../src/core/speech-insights';
import { SpeechInsights } from '../../src/features/SpeakBooth/SpeechInsights';

afterEach(cleanup);

describe('core/speech-insights & <SpeechInsights />', () => {
  it('computes 6 pace windows, pause markers > 1.5s, and attempt-over-attempt deltas', () => {
    const timeline = buildPaceTimeline(10, 10, [0.5, 1.0, 2.0, 4.0, 6.2, 7.0, 9.1, 12.0]);
    expect(timeline).toHaveLength(6);
    expect(timeline[0]?.wpm).toBe(48);
    expect(timeline[1]?.wpm).toBe(36);

    const even = buildPaceTimeline(60, 30);
    expect(even).toHaveLength(6);
    expect(even[0]?.wpm).toBe(120);

    const pauses = detectPauseMarkers([0.5, 1.2, 3.5, 4.0, 6.2]);
    expect(pauses).toEqual([
      { atSec: 1.2, durationSec: 2.3 },
      { atSec: 4.0, durationSec: 2.2 },
    ]);
    expect(detectPauseMarkers([1.0])).toEqual([]);

    const deltas = computeAttemptDeltas(
      { score: 86, wpm: 134, fillers: 1 },
      { score: 80, wpm: 122, fillers: 3 },
    );
    expect(deltas).toEqual({ scoreDelta: 6, wpmDelta: 12, fillerDelta: -2 });
    expect(computeAttemptDeltas({ score: 80, wpm: 120 }, null)).toBeNull();
    expect(formatSignedDelta(6)).toBe('+6');
    expect(formatSignedDelta(-2)).toBe('-2');
    expect(formatSignedDelta(0)).toBe('0');
  });

  it('renders the pace timeline SVG, pause summary, and vs-last deltas', () => {
    render(
      <SpeechInsights
        timeline={buildPaceTimeline(60, 30)}
        pauses={[{ atSec: 8.0, durationSec: 2.1 }]}
        deltas={{ scoreDelta: 5, wpmDelta: -4, fillerDelta: -1 }}
      />,
    );
    expect(screen.getByRole('img', { name: /30-second speaking pace timeline/i })).toBeTruthy();
    expect(screen.getByText(/\+5/)).toBeTruthy();
    expect(screen.getByText(/2\.1s at 8\.0s/)).toBeTruthy();
  });
});
