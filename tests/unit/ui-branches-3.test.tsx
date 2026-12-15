/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GuidedTour } from '../../src/components/GuidedTour';
import { HeroStage } from '../../src/components/HeroStage';
import { NavBar } from '../../src/components/NavBar';
import { StatsTicker } from '../../src/components/StatsTicker';
import { CampusEnquiry } from '../../src/features/CampusEnquiry/CampusEnquiry';
import { CircleQuiz } from '../../src/features/CircleQuiz/CircleQuiz';
import { AudienceProvider } from '../../src/hooks/useAudience';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('remaining UI branches (NavBar Shift+Tab, HeroStage, GuidedTour, StatsTicker, CircleQuiz, CampusEnquiry)', () => {
  it('covers HeroStage without tour button, GuidedTour closed, and StatsTicker rAF animation', () => {
    render(<HeroStage audience="founder" />);
    expect(screen.queryByRole('button', { name: /Take the 60-s tour/i })).toBeNull();
    cleanup();

    render(
      <GuidedTour open={false} index={0} onNext={vi.fn()} onPrev={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementationOnce((cb) => {
        cb(performance.now() + 2000);
        return 1;
      })
      .mockImplementation(() => 2);
    render(<StatsTicker />);
    expect(screen.getByText('6,000+')).toBeTruthy();
    rafSpy.mockRestore();
  });

  it('covers NavBar Shift+Tab wrap inside mobile drawer, CircleQuiz Back, and CampusEnquiry status', async () => {
    const user = userEvent.setup();
    render(<NavBar />);
    await user.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    await user.keyboard('{Shift>}{Tab}{/Shift}{Tab}');
    await user.keyboard('{Escape}');
    cleanup();

    render(
      <AudienceProvider>
        <CircleQuiz />
      </AudienceProvider>,
    );
    const firstOpt = screen.getAllByRole('button')[0]!;
    await user.click(firstOpt);
    await user.click(screen.getByRole('button', { name: /Back/i }));
    cleanup();

    render(<CampusEnquiry />);
    fireEvent.submit(screen.getByRole('button', { name: /Request/i }).closest('form')!);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});
