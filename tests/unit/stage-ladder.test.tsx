/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { encodeCardToken, parseCardParams, renderCardSvg } from '../../src/core/card-params';
import {
  buildStageLadder,
  loadLadderEntries,
  recordLadderAttempt,
  STAGE_LADDER_STORAGE_KEY,
  toLocalDateKey,
} from '../../src/core/stage-ladder';
import { StageLadder } from '../../src/features/SpeakBooth/StageLadder';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('core/stage-ladder & /api/card streak', () => {
  it('saves attempts locally, computes 30-day grid, consecutive streak, and personal best', () => {
    const today = new Date(2026, 11, 15);
    expect(toLocalDateKey(today)).toBe('2026-12-15');
    expect(loadLadderEntries()).toEqual([]);

    recordLadderAttempt({ date: '2026-12-13', score: 74, wpm: 120, lang: 'en-IN' });
    recordLadderAttempt({ date: '2026-12-14', score: 88, wpm: 132, lang: 'hi-IN' });
    const entries = recordLadderAttempt({ date: '2026-12-15', score: 81, wpm: 128, lang: 'en-IN' });
    expect(entries).toHaveLength(3);
    expect(window.localStorage.getItem(STAGE_LADDER_STORAGE_KEY)).toContain('2026-12-15');

    const snap = buildStageLadder(entries, today);
    expect(snap.days).toHaveLength(30);
    expect(snap.streak).toBe(3);
    expect(snap.personalBest).toBe(88);
    expect(snap.days.filter((d) => d.active)).toHaveLength(3);

    // Yesterday-only streak still counts as 1
    const yestSnap = buildStageLadder(
      [{ date: '2026-12-14', score: 70, wpm: 110, lang: 'ta-IN' }],
      today,
    );
    expect(yestSnap.streak).toBe(1);
  });

  it('includes clamped streak on /api/card only when streak >= 2', () => {
    const one = parseCardParams(
      new URLSearchParams('topicId=stage-1&score=84&wpm=130&fillers=0&streak=1'),
    );
    expect(one.streak).toBeUndefined();
    expect(renderCardSvg(one)).not.toContain('STREAK');

    const five = parseCardParams(
      new URLSearchParams('topicId=stage-1&score=90&wpm=134&fillers=0&streak=5'),
    );
    expect(five.streak).toBe(5);
    expect(encodeCardToken(five)).toContain('streak=5');
    expect(renderCardSvg(five)).toContain('5-DAY STREAK');

    const clamped = parseCardParams(new URLSearchParams('streak=9999'));
    expect(clamped.streak).toBe(365);
  });

  it('renders 30 cells, streak count, personal best, and milestone rungs', () => {
    const snap = buildStageLadder(
      [
        { date: '2026-12-13', score: 75, wpm: 120, lang: 'en-IN' },
        { date: '2026-12-14', score: 82, wpm: 125, lang: 'en-IN' },
        { date: '2026-12-15', score: 91, wpm: 130, lang: 'hi-IN' },
      ],
      new Date(2026, 11, 15),
    );
    const { container } = render(<StageLadder ladder={snap} />);
    expect(screen.getByText('30-day Stage Ladder')).toBeTruthy();
    expect(screen.getByText('3-day', { selector: 'strong' })).toBeTruthy();
    expect(screen.getByText('91/100')).toBeTruthy();
    expect(container.querySelectorAll('.sb-ladder-cell')).toHaveLength(30);
    expect(container.querySelectorAll('.sb-rung-reached')).toHaveLength(1);
  });
});
