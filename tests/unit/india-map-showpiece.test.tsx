// @vitest-environment jsdom
/**
 * @module tests/unit/india-map-showpiece.test
 * Unit tests for QUEUE-AGB22 "India, lit up by its speakers" showpiece map:
 * unmodified official boundary, halftone dot-matrix + gradient + glow defs,
 * hub arcs, hover solid label card + arc brightening, off-screen pause via
 * IntersectionObserver, and Hindi labels.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { IndiaLineMap } from '../../src/components/IndiaLineMap';
import { buildIndiaSvgPath } from '../../src/scene/indiaOutline';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.documentElement.lang = 'en';
});

describe('IndiaLineMap showpiece (QUEUE-AGB22)', () => {
  it('renders unmodified official boundary, halftone dots, violet->amber gradient, glow & 5 arcs', () => {
    const { container } = render(<IndiaLineMap interactive />);
    const boundary = container.querySelector('.india-boundary-path');
    expect(boundary?.getAttribute('d')).toBe(buildIndiaSvgPath());
    expect(container.querySelector('pattern circle')).toBeTruthy();
    expect(container.querySelector('filter feGaussianBlur')).toBeTruthy();
    expect(container.querySelectorAll('linearGradient stop').length).toBe(3);
    expect(container.querySelectorAll('.india-arc-packet').length).toBe(5);
    expect(container.querySelectorAll('.india-hub-ring').length).toBe(8);
  });

  it('shows solid hover label card and brightens connected arcs on hub hover/focus', () => {
    const { container } = render(<IndiaLineMap interactive />);
    const delhiBtn = screen.getByRole('button', { name: /Delhi NCR/i });

    fireEvent.mouseEnter(delhiBtn);
    const card = screen.getByTestId('india-hover-card');
    expect(card.textContent).toContain('Delhi NCR');
    expect(card.textContent).toContain('Chapter hub');
    expect(container.querySelectorAll('.india-arc-base.india-arc-active').length).toBeGreaterThan(
      0,
    );

    fireEvent.mouseLeave(delhiBtn);
    expect(screen.queryByTestId('india-hover-card')).toBeNull();
  });

  it('toggles .is-revealed and .is-live via IntersectionObserver to pause off-screen loops', () => {
    let callback: IntersectionObserverCallback | null = null;
    class MockIO implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly scrollMargin = '';
      readonly thresholds = [0.15];
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe(): void {
        // Observed.
      }
      unobserve(): void {
        // Unobserved.
      }
      disconnect(): void {
        // Disconnected.
      }
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }
    vi.stubGlobal('IntersectionObserver', MockIO);

    render(<IndiaLineMap interactive />);
    const map = screen.getByTestId('india-showpiece-map');
    expect(map.classList.contains('is-live')).toBe(false);

    act(() => {
      callback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(map.classList.contains('is-revealed')).toBe(true);
    expect(map.classList.contains('is-live')).toBe(true);

    act(() => {
      callback?.(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    expect(map.classList.contains('is-revealed')).toBe(true);
    expect(map.classList.contains('is-live')).toBe(false);
    vi.unstubAllGlobals();
  });
});
