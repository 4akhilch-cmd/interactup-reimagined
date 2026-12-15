// @vitest-environment jsdom
/**
 * @module tests/unit/hero-photo-expand.test
 * Unit tests for Effect 2 (HeroPhotoExpand): lazy 16:9 image with explicit
 * dimensions (zero CLS/LCP impact), JS scroll fallback progress, and
 * reduced-motion static state.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { HeroPhotoExpand } from '../../src/effects/HeroPhotoExpand';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mockMatchMedia(reduced: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('HeroPhotoExpand (Effect 2)', () => {
  it('renders a lazy 16:9 stage photo with explicit dimensions and sets --hpe-progress fallback', () => {
    mockMatchMedia(false);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    Object.defineProperty(globalThis, 'CSS', {
      configurable: true,
      value: { supports: () => false },
    });

    render(<HeroPhotoExpand />);
    const band = screen.getByTestId('hero-photo-expand');
    const img = band.querySelector('img');
    expect(img?.getAttribute('loading')).toBe('lazy');
    expect(img?.getAttribute('width')).toBe('640');
    expect(img?.getAttribute('height')).toBe('361');
    expect(band.style.getPropertyValue('--hpe-progress')).toMatch(/^\d+\.\d{3}$/);
  });

  it('stays static under prefers-reduced-motion: reduce', () => {
    mockMatchMedia(true);
    render(<HeroPhotoExpand />);
    const band = screen.getByTestId('hero-photo-expand');
    expect(band.style.getPropertyValue('--hpe-progress')).toBe('');
  });
});
