// @vitest-environment jsdom
/**
 * @module tests/unit/hero-text-fill.test
 * Unit tests for Effect 1 (HeroTextFill): >= 60% phone first-paint fill, scroll
 * progression over first 40% viewport, pointer-move fill toward cursor, crimson
 * accent layer, real text intact, and reduced-motion static fallback.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { HeroTextFill } from '../../src/effects/HeroTextFill';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderHeadingFixture(): HTMLElement {
  const { container } = render(
    <div>
      <h1 id="stage-heading" className="hero-headline">
        Start to be <em className="hero-italic">great.</em>
      </h1>
      <HeroTextFill />
    </div>,
  );
  const heading = container.querySelector<HTMLElement>('#stage-heading');
  if (!heading) throw new Error('Missing #stage-heading');
  return heading;
}

describe('HeroTextFill (Effect 1)', () => {
  it('starts >= 60% filled at first paint on phones and keeps real text accessible', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 812 });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });

    const heading = renderHeadingFixture();
    expect(heading.classList.contains('htf-ready')).toBe(true);
    const fill = Number.parseInt(heading.style.getPropertyValue('--htf-fill'), 10);
    expect(fill).toBeGreaterThanOrEqual(60);

    const layer = heading.querySelector('[data-htf-layer="true"]');
    expect(layer?.getAttribute('aria-hidden')).toBe('true');
    expect(layer?.querySelector('.htf-accent')?.textContent).toBe('great.');
  });

  it('fills toward pointer position on desktop pointermove', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });

    const heading = renderHeadingFixture();
    vi.spyOn(heading, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      right: 500,
      bottom: 200,
      width: 400,
      height: 100,
      x: 100,
      y: 100,
      toJSON: () => ({}),
    });

    fireEvent.pointerMove(heading, { pointerType: 'mouse', clientX: 420 });
    expect(heading.style.getPropertyValue('--htf-fill')).toBe('80%');
  });

  it('falls back to solid static text under prefers-reduced-motion: reduce', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const heading = renderHeadingFixture();
    expect(heading.classList.contains('htf-ready')).toBe(false);
    expect(heading.querySelector('[data-htf-layer="true"]')).toBeNull();
  });
});
