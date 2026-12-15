/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INTERVIEW_QUESTIONS, pickInterviewSet } from '../../src/content/interview';
import {
  beginDebateTurn,
  buildDebateVerdict,
  createDebateState,
  DEBATE_TURNS,
  getActiveSpeakerName,
  getCurrentTurn,
  recordDebateTurn,
  tossDebateSides,
} from '../../src/core/debate';
import { DebateDuo } from '../../src/features/SpeakBooth/DebateDuo';
import { MockInterview } from '../../src/features/SpeakBooth/MockInterview';
import { SpeakBooth } from '../../src/features/SpeakBooth/SpeakBooth';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('core/debate state machine & DebateDuo UI', () => {
  it('runs coin toss, 4 turns (FOR/AGAINST 45s + 20s rebuttals), and computes honest verdict', () => {
    const initial = createDebateState('Remote work vs campus life');
    expect(initial.phase).toBe('setup');
    expect(beginDebateTurn(initial).phase).toBe('setup');

    const tossed = tossDebateSides('Aarav', 'Riya', 'AI helps students', () => 0.2);
    expect(tossed.forSpeaker).toBe('Aarav');
    expect(tossed.againstSpeaker).toBe('Riya');
    expect(tossed.phase).toBe('handoff');
    expect(getCurrentTurn(tossed)?.durationSec).toBe(45);
    expect(getActiveSpeakerName(tossed)).toBe('Aarav');

    const swapped = tossDebateSides('', '', '', () => 0.8);
    expect(swapped.forSpeaker).toBe('Speaker B');

    let state = tossed;
    const speeches = [
      'Students gain confidence when they practise speaking weekly across campus chapters.',
      'Um, like, actually, maybe students need more time before joining debates.',
      'Structured feedback builds clarity and real leadership skills fast.',
      'Um, well, debate pressure can sometimes intimidate beginners.',
    ];
    for (let i = 0; i < DEBATE_TURNS.length; i += 1) {
      state = beginDebateTurn(state);
      expect(state.phase).toBe('speaking');
      state = recordDebateTurn(
        state,
        speeches[i] ?? '',
        DEBATE_TURNS[i]?.durationSec ?? 20,
        'en-IN',
      );
    }

    expect(state.phase).toBe('verdict');
    expect(getCurrentTurn(state)).toBeNull();
    expect(getActiveSpeakerName(state)).toBe('');
    expect(recordDebateTurn(state, 'ignored', 10)).toBe(state);

    const verdict = buildDebateVerdict(state.records);
    expect(verdict.fewerFillers).toBe('for');
    expect(verdict.forWords).toBeGreaterThan(0);
    expect(verdict.againstWords).toBeGreaterThan(0);
  });

  it('walks through DebateDuo UI from setup to verdict card', async () => {
    const user = userEvent.setup();
    render(<DebateDuo lang="en-IN" onLang={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Shuffle motion/i }));
    await user.click(screen.getByRole('button', { name: /Toss coin/i }));
    expect(screen.getByText(/Hand the phone to/i)).toBeTruthy();

    for (let i = 0; i < 4; i += 1) {
      await user.click(screen.getByRole('button', { name: /start .* turn/i }));
      const box = screen.getByLabelText(/Type what you would say/i);
      await user.type(box, 'Clear structured arguments with concrete campus evidence.');
      await user.click(screen.getByRole('button', { name: /Score my response/i }));
    }

    expect(screen.getByText(/Based on pace, fillers and length/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /New Debate Duo/i }));
    expect(screen.getByRole('button', { name: /Toss coin/i })).toBeTruthy();
  });
});

describe('content/interview & MockInterview UI & SpeakBooth tabs', () => {
  it('picks 3 distinct interview questions and completes a 3-question MockInterview summary', async () => {
    expect(INTERVIEW_QUESTIONS.length).toBeGreaterThanOrEqual(3);
    expect(pickInterviewSet(3, 0)).toHaveLength(3);

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('', { status: 500 }))),
    );
    const user = userEvent.setup();
    render(<MockInterview lang="en-IN" />);

    for (let i = 0; i < 3; i += 1) {
      await user.click(screen.getByRole('button', { name: /Start answering now/i }));
      const box = screen.getByLabelText(/Type what you would say/i);
      await user.type(box, 'I led our campus speaking club and structured weekly peer practice.');
      await user.click(screen.getByRole('button', { name: /Score my response/i }));
    }

    expect(await screen.findByText(/Mock interview summary/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Start a fresh 3-question mock/i }));
    expect(screen.getByText(/Question 1 of 3/i)).toBeTruthy();
  });

  it('switches between Solo 30 s, Debate Duo, and Mock Interview tabs in SpeakBooth', async () => {
    const user = userEvent.setup();
    render(<SpeakBooth />);
    await user.click(screen.getByRole('tab', { name: /Debate Duo/i }));
    expect(screen.getByRole('button', { name: /Toss coin/i })).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: /Mock Interview/i }));
    expect(screen.getByText(/Question 1 of 3/i)).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: /Solo 30 s/i }));
    expect(screen.getByRole('button', { name: /Type instead/i })).toBeTruthy();
  });
});
