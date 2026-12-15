/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import {
  closeTour,
  createTourState,
  nextTourStep,
  openTour,
  prevTourStep,
  shouldAutoStartTour,
  TOUR_STEPS,
} from '../../src/core/tour';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('core/tour pure state machine', () => {
  it('handles start, next, prev, finish, close, and ?tour=1 query detection', () => {
    expect(shouldAutoStartTour('?tour=1')).toBe(true);
    expect(shouldAutoStartTour('?for=student')).toBe(false);

    let s = createTourState(false);
    expect(s).toEqual({ open: false, index: 0 });
    expect(nextTourStep(s)).toEqual(s);
    expect(prevTourStep(s)).toEqual(s);

    s = openTour();
    expect(s).toEqual({ open: true, index: 0 });
    expect(prevTourStep(s).index).toBe(0);

    for (let i = 1; i < TOUR_STEPS.length; i += 1) {
      s = nextTourStep(s);
      expect(s.index).toBe(i);
    }
    expect(nextTourStep(s)).toEqual(closeTour());
  });
});

describe('<GuidedTour /> via <App />', () => {
  it('starts from the hero button, steps through all 6 stops, and closes on Finish', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Take the 60-s tour/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Step 1 \/ 6/i)).toBeTruthy();

    for (let step = 1; step < TOUR_STEPS.length; step += 1) {
      await user.click(within(dialog).getByRole('button', { name: /Next/i }));
      expect(
        within(dialog).getByText(new RegExp(`Step ${String(step + 1)} / 6`, 'i')),
      ).toBeTruthy();
    }

    await user.click(within(dialog).getByRole('button', { name: /Back/i }));
    expect(within(dialog).getByText(/Step 5 \/ 6/i)).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: /Next/i }));
    await user.click(within(dialog).getByRole('button', { name: /Finish tour/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 15000);
});
