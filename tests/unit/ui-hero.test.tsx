/**
 * @vitest-environment jsdom
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUDIENCE_SUBLINES, HeroStage } from '../../src/components/HeroStage';
import { IndiaLineMap } from '../../src/components/IndiaLineMap';
import { MobileStickyBar } from '../../src/components/MobileStickyBar';
import { isReducedMotion } from '../../src/components/motionPrefs';
import { StageCurtain } from '../../src/components/StageCurtain';
import { StatsTicker } from '../../src/components/StatsTicker';
import { CITIES, MISSION, STATS, TAGLINE } from '../../src/content/impact';
import { LINKS } from '../../src/content/links';
import {
  buildHubBeacons,
  buildIndiaSvgPath,
  INDIA_OUTLINE,
  projectCitiesSvg,
  projectLatLonSvg,
} from '../../src/scene/indiaOutline';

function setReducedMotion(matches: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn(() => ({ matches }) as MediaQueryList),
  });
}

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: undefined,
  });
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: undefined,
  });
});

describe('indiaOutline official boundary projection', () => {
  it('projects the full official Survey of India outline and merged city beacons', () => {
    expect(INDIA_OUTLINE.length).toBeGreaterThan(100);
    const path = buildIndiaSvgPath();
    expect(path.startsWith('M')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);

    const beacons = buildHubBeacons(CITIES);
    expect(beacons.some((b) => b.name === 'Mumbai · Pune' && b.combined)).toBe(true);
    const projected = projectCitiesSvg(beacons);
    expect(projected).toHaveLength(beacons.length);

    const [x, y] = projectLatLonSvg(28.61, 77.21);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
  });
});

describe('<IndiaLineMap />', () => {
  it('renders official India boundary, draw animation class, reduced motion, and compact hubs', () => {
    const { container, rerender } = render(<IndiaLineMap />);
    expect(screen.getByRole('img', { name: /Official map of India/i })).toBeTruthy();
    expect(screen.getByText('Mumbai · Pune')).toBeTruthy();
    expect(screen.getByText('Delhi NCR')).toBeTruthy();
    expect(container.querySelector('.india-line-map-draw')).toBeTruthy();

    setReducedMotion(true);
    rerender(<IndiaLineMap />);
    expect(container.querySelector('.india-line-map-draw')).toBeNull();

    rerender(<IndiaLineMap compact showTierHubs />);
    expect(container.querySelector('.india-line-map-compact')).toBeTruthy();
    expect(container.querySelectorAll('.india-tier-dot').length).toBeGreaterThan(0);
  });

  it('opens a city sheet from a hub button, hides Tap a city hint, and returns focus on Escape', async () => {
    const user = userEvent.setup();
    render(<IndiaLineMap interactive />);
    expect(screen.getByText('Tap a city')).toBeTruthy();

    const delhiBtn = screen.getByRole('button', { name: /Delhi NCR: see what's on/i });
    await user.click(delhiBtn);

    expect(screen.queryByText('Tap a city')).toBeNull();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Open to members across India')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Join the community/i }).getAttribute('href')).toBe(
      LINKS.whatsappCommunity,
    );

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(delhiBtn);
  });
});

describe('motionPrefs & <StatsTicker /> poster band', () => {
  it('checks reduced motion safely and counts up poster numerals once when visible', () => {
    expect(isReducedMotion()).toBe(false);
    let ioCb: IntersectionObserverCallback | undefined;
    const disconnect = vi.fn();
    class FakeIO {
      constructor(cb: IntersectionObserverCallback) {
        ioCb = cb;
      }
      observe = vi.fn();
      disconnect = disconnect;
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      writable: true,
      configurable: true,
      value: FakeIO,
    });
    let rafCb: FrameRequestCallback | undefined;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
      rafCb = fn;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    render(<StatsTicker />);
    act(() => {
      ioCb?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
      rafCb?.(performance.now() + 2000);
    });
    expect(disconnect).toHaveBeenCalled();
    expect(screen.getByText('6,000+')).toBeTruthy();
    for (const stat of STATS) {
      expect(screen.getByText(stat.label)).toBeTruthy();
    }
  });

  it('renders final poster numerals immediately under reduced motion', () => {
    setReducedMotion(true);
    expect(isReducedMotion()).toBe(true);
    render(<StatsTicker />);
    expect(screen.getByText('6,000+')).toBeTruthy();
  });
});

describe('<StageCurtain /> & <MobileStickyBar />', () => {
  it('opens curtain once on first visit and skips on revisit, storage error, or reduced motion', () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<StageCurtain />);
    expect(container.querySelector('.stage-curtain')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(container.querySelector('.stage-curtain')).toBeNull();
    unmount();

    const second = render(<StageCurtain />);
    expect(second.container.querySelector('.stage-curtain')).toBeNull();
    second.unmount();

    window.sessionStorage.clear();
    setReducedMotion(true);
    const reduced = render(<StageCurtain />);
    expect(reduced.container.querySelector('.stage-curtain')).toBeNull();
    reduced.unmount();

    setReducedMotion(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('private');
    });
    const errored = render(<StageCurtain />);
    expect(errored.container.querySelector('.stage-curtain')).toBeNull();
  });

  it('renders phone app bar with scrollspy, Find trigger, scroll-hide, keyboard & tour avoidance', () => {
    let ioCb: IntersectionObserverCallback | undefined;
    class FakeIO {
      constructor(cb: IntersectionObserverCallback) {
        ioCb = cb;
      }
      observe = vi.fn();
      disconnect = vi.fn();
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      writable: true,
      configurable: true,
      value: FakeIO,
    });

    const vvListeners: (() => void)[] = [];
    const fakeVV = {
      height: 844,
      addEventListener: (_e: string, fn: () => void) => {
        vvListeners.push(fn);
      },
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'visualViewport', {
      writable: true,
      configurable: true,
      value: fakeVV,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 844,
    });

    const stage = document.createElement('section');
    stage.id = 'stage';
    const booth = document.createElement('section');
    booth.id = 'booth';
    const input = document.createElement('input');
    input.type = 'text';
    document.body.append(stage, booth, input);

    const onEvent = vi.fn();
    window.addEventListener('iu:open-find', onEvent);

    const { rerender } = render(<MobileStickyBar />);
    const nav = screen.getByRole('navigation', { name: 'Quick navigation' });
    expect(nav.querySelectorAll('a, button')).toHaveLength(5);
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBe('true');

    act(() => {
      ioCb?.(
        [{ target: booth, isIntersecting: true } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(screen.getByRole('link', { name: 'Booth' }).getAttribute('aria-current')).toBe('true');

    screen.getByRole('button', { name: 'Find' }).click();
    expect(onEvent).toHaveBeenCalledOnce();

    // Scroll down hides bar, scroll up shows bar
    Object.defineProperty(window, 'scrollY', { writable: true, configurable: true, value: 200 });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(nav.dataset['hidden']).toBe('true');

    Object.defineProperty(window, 'scrollY', { writable: true, configurable: true, value: 120 });
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(nav.dataset['hidden']).toBe('false');

    // Keyboard open via visualViewport hides bar
    fakeVV.height = 420;
    act(() => {
      vvListeners.forEach((fn) => {
        fn();
      });
    });
    expect(screen.queryByRole('navigation', { name: 'Quick navigation' })).toBeNull();

    fakeVV.height = 844;
    act(() => {
      vvListeners.forEach((fn) => {
        fn();
      });
    });
    expect(screen.getByRole('navigation', { name: 'Quick navigation' })).toBeTruthy();

    // Form input focus hides bar
    act(() => {
      input.focus();
      input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    expect(screen.queryByRole('navigation', { name: 'Quick navigation' })).toBeNull();
    act(() => {
      input.blur();
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    expect(screen.getByRole('navigation', { name: 'Quick navigation' })).toBeTruthy();

    // Tour open hides bar
    rerender(<MobileStickyBar tourOpen />);
    expect(screen.queryByRole('navigation', { name: 'Quick navigation' })).toBeNull();

    window.removeEventListener('iu:open-find', onEvent);
    stage.remove();
    booth.remove();
    input.remove();
  });
});

describe('<HeroStage />', () => {
  it('renders Paper hero quote, Start to be great headline, IndiaLineMap, CTAs and audience subline', () => {
    const { rerender } = render(<HeroStage />);
    expect(screen.getByRole('heading', { level: 1, name: /Start to be great\./i })).toBeTruthy();
    expect(screen.getByText(TAGLINE)).toBeTruthy();
    expect(screen.getByText(MISSION)).toBeTruthy();
    expect(screen.getByRole('img', { name: /Official map of India/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Join free on WhatsApp/i }).getAttribute('href')).toBe(
      LINKS.whatsappCommunity,
    );
    expect(
      screen.getByRole('link', { name: /Test your speaking in 30 s/i }).getAttribute('href'),
    ).toBe('#booth');

    rerender(<HeroStage audience="company" />);
    expect(screen.getByText(AUDIENCE_SUBLINES.company)).toBeTruthy();
  });
});
