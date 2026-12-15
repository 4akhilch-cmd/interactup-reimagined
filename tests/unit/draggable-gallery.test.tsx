// @vitest-environment jsdom
/**
 * @module tests/unit/draggable-gallery.test
 * Unit tests for Effect 3 (DraggableGallery): live "N / 8" counter, keyboard arrow
 * stepping, desktop pointer drag + tilt + snap, touch pass-through, and reduced motion.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OnStageGallery } from '../../src/features/OnStageGallery/OnStageGallery';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mockCardLayout(track: HTMLElement): void {
  const cards = Array.from(track.querySelectorAll<HTMLElement>('.osg-card'));
  Object.defineProperty(track, 'offsetLeft', { configurable: true, value: 0 });
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: 400 });
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: cards.length * 260 });
  cards.forEach((card, idx) => {
    Object.defineProperty(card, 'offsetLeft', { configurable: true, value: idx * 260 });
  });
}

describe('DraggableGallery (Effect 3)', () => {
  it('renders live counter starting at 1 / 8 and steps on ArrowRight / ArrowLeft / End / Home', () => {
    render(<OnStageGallery />);
    const counter = screen.getByTestId('osg-counter');
    expect(counter.textContent).toBe('1 / 8');

    const track = screen.getByRole('region', { name: /InteractUp event posters/i });
    mockCardLayout(track);
    expect(track.classList.contains('dg-enhanced')).toBe(true);

    fireEvent.keyDown(track, { key: 'ArrowRight' });
    expect(counter.textContent).toBe('2 / 8');

    fireEvent.keyDown(track, { key: 'ArrowRight' });
    expect(counter.textContent).toBe('3 / 8');

    fireEvent.keyDown(track, { key: 'End' });
    expect(counter.textContent).toBe('8 / 8');

    fireEvent.keyDown(track, { key: 'Home' });
    expect(counter.textContent).toBe('1 / 8');
  });

  it('applies desktop pointer drag with tilt and snaps to nearest card on release', () => {
    render(<OnStageGallery />);
    const track = screen.getByRole('region', { name: /InteractUp event posters/i });
    mockCardLayout(track);

    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 600 });
    expect(track.classList.contains('dg-dragging')).toBe(true);

    fireEvent.pointerMove(track, { pointerType: 'mouse', pointerId: 1, clientX: 80 });
    expect(track.scrollLeft).toBe(520);
    expect(track.style.getPropertyValue('--dg-tilt')).toMatch(/deg$/);

    fireEvent.pointerUp(track, { pointerType: 'mouse', pointerId: 1, clientX: 80 });
    expect(track.classList.contains('dg-dragging')).toBe(false);
    expect(track.style.getPropertyValue('--dg-tilt')).toBe('');
  });

  it('does not hijack touch pointer events on phone', () => {
    render(<OnStageGallery />);
    const track = screen.getByRole('region', { name: /InteractUp event posters/i });
    fireEvent.pointerDown(track, { pointerType: 'touch', button: 0, pointerId: 2, clientX: 300 });
    expect(track.classList.contains('dg-dragging')).toBe(false);
  });

  it('disables tilt under prefers-reduced-motion: reduce', () => {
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

    render(<OnStageGallery />);
    const track = screen.getByRole('region', { name: /InteractUp event posters/i });
    mockCardLayout(track);

    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, pointerId: 3, clientX: 500 });
    fireEvent.pointerMove(track, { pointerType: 'mouse', pointerId: 3, clientX: 200 });
    expect(track.style.getPropertyValue('--dg-tilt')).toBe('0.00deg');
    fireEvent.pointerUp(track, { pointerType: 'mouse', pointerId: 3, clientX: 200 });
  });
});
