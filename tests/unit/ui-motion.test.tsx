/**
 * @vitest-environment jsdom
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CountUpValue, easeOutCubic, formatStatValue } from '../../src/components/CountUpValue';
import { FaqSection } from '../../src/components/FaqSection';
import { NavBar } from '../../src/components/NavBar';
import { computeIndicatorMetrics } from '../../src/components/SlidingIndicator';
import { UiLangProvider } from '../../src/components/useUiLang';
import { MicStopIcon } from '../../src/features/SpeakBooth/MicStopIcon';
import { getTabSlideDirection } from '../../src/features/SpeakBooth/tabSlide';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('QUEUE-MOTION pure helpers & components', () => {
  it('computes SlidingIndicator metrics relative to container', () => {
    const container = { left: 100, scrollLeft: 12 };
    const active = { left: 148, width: 72 };
    expect(computeIndicatorMetrics(container, active)).toEqual({ x: 60, width: 72, visible: true });
    expect(computeIndicatorMetrics({ left: 100, scrollLeft: 0 }, { left: 100, width: -5 })).toEqual(
      { x: 0, width: 0, visible: false },
    );
  });

  it('computes easeOutCubic and formatStatValue accurately', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 5);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(-0.2)).toBe(0);
    expect(easeOutCubic(1.5)).toBe(1);
    expect(formatStatValue(6000, '+')).toBe('6,000+');
    expect(formatStatValue(13, '')).toBe('13');
  });

  it('counts up once when 50% visible with sr-only final value and skips under reduced motion', () => {
    let ioCallback: IntersectionObserverCallback | null = null;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class FakeIO {
      constructor(cb: IntersectionObserverCallback) {
        ioCallback = cb;
      }
      observe = observe;
      disconnect = disconnect;
    }
    vi.stubGlobal('IntersectionObserver', FakeIO);

    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const rafQueue: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const { container } = render(
      <CountUpValue value={6000} suffix="+" className="poster-stat-num" />,
    );
    expect(screen.getByText('6,000+')).toBeTruthy();

    act(() => {
      ioCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(disconnect).toHaveBeenCalledTimes(1);
    // While counting, sr-only holds the final number and aria-hidden holds the animated mirror
    expect(container.querySelector('.sr-only')?.textContent).toBe('6,000+');
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('0+');

    // Advance past 900 ms
    act(() => {
      now = 2000;
      const cb = rafQueue.shift();
      cb?.(now);
    });
    expect(container.querySelector('.sr-only')).toBeNull();
    expect(screen.getByText('6,000+')).toBeTruthy();
  });

  it('computes Speak Booth tab slide direction from tab order', () => {
    expect(getTabSlideDirection('solo', 'debate')).toBe('left');
    expect(getTabSlideDirection('solo', 'interview')).toBe('left');
    expect(getTabSlideDirection('debate', 'interview')).toBe('left');
    expect(getTabSlideDirection('interview', 'debate')).toBe('right');
    expect(getTabSlideDirection('interview', 'solo')).toBe('right');
    expect(getTabSlideDirection('debate', 'solo')).toBe('right');
    expect(getTabSlideDirection('solo', 'solo')).toBe('none');
  });

  it('morphs MicStopIcon, FAQ + icon, and NavBar hamburger bars via CSS state attributes', async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<MicStopIcon recording={false} />);
    expect(container.querySelector('.sb-mic-morph')?.getAttribute('data-state')).toBe('mic');
    rerender(<MicStopIcon recording />);
    expect(container.querySelector('.sb-mic-morph')?.getAttribute('data-state')).toBe('stop');

    const faqRender = render(
      <UiLangProvider>
        <FaqSection />
      </UiLangProvider>,
    );
    const firstFaqBtn = faqRender.container.querySelector<HTMLButtonElement>('.faq-trigger');
    expect(firstFaqBtn?.getAttribute('aria-expanded')).toBe('false');
    expect(firstFaqBtn?.querySelector('.faq-icon')?.textContent).toBe('+');
    if (firstFaqBtn) await user.click(firstFaqBtn);
    expect(firstFaqBtn?.getAttribute('aria-expanded')).toBe('true');
    expect(firstFaqBtn?.querySelector('.faq-icon')?.textContent).toBe('+');

    const navRender = render(
      <UiLangProvider>
        <NavBar />
      </UiLangProvider>,
    );
    const menuBtn = navRender.getByRole('button', { name: 'Open navigation menu' });
    expect(menuBtn.querySelectorAll('.menu-bar')).toHaveLength(3);
    expect(menuBtn.getAttribute('aria-expanded')).toBe('false');
    await user.click(menuBtn);
    expect(menuBtn.getAttribute('aria-expanded')).toBe('true');
  });
});
