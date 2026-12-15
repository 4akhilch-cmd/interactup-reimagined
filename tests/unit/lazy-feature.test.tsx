/**
 * @vitest-environment jsdom
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CampusEnquiry,
  CircleQuiz,
  ProgramExplorer,
  ProjectBriefBuilder,
  SpeakBooth,
} from '../../src/features';
import { createLazyFeature } from '../../src/features/LazyFeature';
import { AudienceProvider } from '../../src/hooks/useAudience';

interface FakeObserverRecord {
  readonly callback: IntersectionObserverCallback;
  readonly disconnect: ReturnType<typeof vi.fn>;
  readonly observe: ReturnType<typeof vi.fn>;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('createLazyFeature & features/index', () => {
  it('waits for IntersectionObserver before mounting the lazy chunk and cleans up on unmount', async () => {
    const records: FakeObserverRecord[] = [];
    class FakeIntersectionObserver {
      readonly disconnect = vi.fn();
      readonly observe = vi.fn();
      readonly unobserve = vi.fn();
      readonly takeRecords = vi.fn(() => []);
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds: readonly number[] = [];

      constructor(callback: IntersectionObserverCallback) {
        records.push({ callback, disconnect: this.disconnect, observe: this.observe });
      }
    }
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);

    const DemoLazy = createLazyFeature(
      () => Promise.resolve({ default: () => <p>Loaded lazy demo</p> }),
      'lf-skel-quiz',
      'Loading demo…',
    );

    const { unmount } = render(<DemoLazy />);
    expect(screen.getByRole('status', { name: 'Loading demo…' })).toBeTruthy();
    expect(screen.queryByText('Loaded lazy demo')).toBeNull();
    expect(records).toHaveLength(1);
    const rec = records[0]!;

    // Non-intersecting entry must keep skeleton mounted
    act(() => {
      rec.callback(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        rec as unknown as IntersectionObserver,
      );
    });
    expect(screen.queryByText('Loaded lazy demo')).toBeNull();

    // Intersecting entry mounts the lazy component and disconnects the observer
    act(() => {
      rec.callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        rec as unknown as IntersectionObserver,
      );
    });
    expect(await screen.findByText('Loaded lazy demo')).toBeTruthy();
    expect(rec.disconnect).toHaveBeenCalled();

    unmount();
  });

  it('disconnects IntersectionObserver if unmounted before intersecting and mounts immediately when IO is absent', async () => {
    const disconnect = vi.fn();
    class FakeIO {
      observe = vi.fn();
      disconnect = disconnect;
    }
    vi.stubGlobal('IntersectionObserver', FakeIO);

    const UnmountLazy = createLazyFeature(
      () => Promise.resolve({ default: () => <p>Never mounted</p> }),
      'lf-skel-brief',
      'Loading unmount demo…',
    );
    const { unmount } = render(<UnmountLazy />);
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();

    // Without IntersectionObserver, mounts immediately
    vi.stubGlobal('IntersectionObserver', undefined);
    const ImmediateLazy = createLazyFeature(
      () => Promise.resolve({ default: () => <p>Immediate demo</p> }),
      'lf-skel-brief',
      'Loading immediate…',
    );
    render(<ImmediateLazy />);
    expect(await screen.findByText('Immediate demo')).toBeTruthy();
  });

  it('mounts all five lazy interactive features from features/index when IO is absent', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(
      <AudienceProvider>
        <SpeakBooth />
        <ProgramExplorer />
        <CircleQuiz />
        <ProjectBriefBuilder />
        <CampusEnquiry />
      </AudienceProvider>,
    );
    expect(
      await screen.findByText(/Bring InteractUp to your campus/i, {}, { timeout: 10_000 }),
    ).toBeTruthy();
    expect(
      await screen.findByText(/Generate WhatsApp brief/i, {}, { timeout: 10_000 }),
    ).toBeTruthy();
    expect(await screen.findByText(/Type instead/i, {}, { timeout: 10_000 })).toBeTruthy();
    expect(await screen.findByText(/All tracks/i, {}, { timeout: 10_000 })).toBeTruthy();
    expect(await screen.findByText(/Question 1 of 3/i, {}, { timeout: 10_000 })).toBeTruthy();
  }, 15_000);
});
