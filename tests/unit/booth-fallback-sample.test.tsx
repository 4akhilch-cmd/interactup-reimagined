/**
 * @vitest-environment jsdom
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FALLBACK_REASON, SOLO_SAMPLE_SPEECH } from '../../src/core/sample-speech';
import { scoreSpeech } from '../../src/core/speech-score';
import { DebateDuo } from '../../src/features/SpeakBooth/DebateDuo';
import { MockInterview } from '../../src/features/SpeakBooth/MockInterview';
import { SpeakBooth } from '../../src/features/SpeakBooth/SpeakBooth';
import { useSpeechCapture, type CaptureControl } from '../../src/hooks/useSpeechCapture';

function installFakeRecognition(onStart: (rec: FakeRec) => void): void {
  Object.defineProperty(window, 'SpeechRecognition', {
    configurable: true,
    value: class FakeRecImpl implements FakeRec {
      lang = 'en-IN';
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start(): void {
        onStart(this);
      }
      stop(): void {
        /* noop */
      }
      abort(): void {
        /* noop */
      }
    },
  });
}

interface FakeRec {
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: unknown) => void) | null;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (window as { SpeechRecognition?: unknown }).SpeechRecognition;
  delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  delete document.documentElement.dataset['motion'];
  window.localStorage.clear();
});

describe('Speak Booth mic-free fallbacks & sample speeches', () => {
  it('validates realistic ~60-word sample with 3 fillers', () => {
    const scored = scoreSpeech({
      transcript: SOLO_SAMPLE_SPEECH.transcript,
      durationSeconds: SOLO_SAMPLE_SPEECH.durationSeconds,
      longestPauseSeconds: SOLO_SAMPLE_SPEECH.longestPauseSeconds,
      lang: 'en-IN',
    });
    expect(scored.wordCount).toBeGreaterThanOrEqual(55);
    expect(scored.wordCount).toBeLessThanOrEqual(68);
    expect(scored.fillerCount).toBe(3);
  });

  it('triggers calm fallback on missing API, not-allowed, service-not-allowed, and 8s silence', () => {
    vi.useFakeTimers();
    const ctrlRef: { current: CaptureControl | null } = { current: null };
    function Harness() {
      ctrlRef.current = useSpeechCapture();
      return null;
    }
    render(<Harness />);

    const onFallback = vi.fn();
    const cb = { lang: 'en-IN' as const, onTranscript: vi.fn(), onLevels: vi.fn(), onFallback };
    const startCapture = (): boolean => ctrlRef.current?.start(cb) ?? false;

    // 1. Missing API
    expect(startCapture()).toBe(false);
    expect(onFallback).toHaveBeenLastCalledWith(FALLBACK_REASON);

    // 2. not-allowed error
    let activeRec: FakeRec | null = null;
    installFakeRecognition((r) => {
      activeRec = r;
    });
    expect(startCapture()).toBe(true);
    act(() => {
      activeRec?.onerror?.({ error: 'not-allowed' });
    });
    expect(onFallback).toHaveBeenCalledTimes(2);

    // 3. service-not-allowed error
    expect(startCapture()).toBe(true);
    act(() => {
      activeRec?.onerror?.({ error: 'service-not-allowed' });
    });
    expect(onFallback).toHaveBeenCalledTimes(3);

    // 4. 8s silence timeout
    expect(startCapture()).toBe(true);
    act(() => {
      vi.advanceTimersByTime(8100);
    });
    expect(onFallback).toHaveBeenCalledTimes(4);
    expect(onFallback).toHaveBeenLastCalledWith(FALLBACK_REASON);
  });

  it('runs the 25-second Solo sample instantly under reduced motion and labels it Sample speech', async () => {
    const user = userEvent.setup();
    document.documentElement.dataset['motion'] = 'reduce';
    render(<SpeakBooth />);

    await user.click(screen.getByRole('button', { name: 'No mic? Try a 25-second sample' }));
    expect(screen.getByText(/Sample speech · Not a real member/i)).toBeTruthy();
    expect(screen.getByText('out of 100')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Share my card' })).toBeTruthy();
  });

  it('runs one-tap samples in Debate Duo and Mock Interview', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DebateDuo lang="en-IN" onLang={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'No mic? Try a sample debate' }));
    expect(screen.getByText(/Debate Duo verdict · Sample speech/i)).toBeTruthy();
    unmount();

    render(<MockInterview lang="en-IN" />);
    await user.click(screen.getByRole('button', { name: 'No mic? Try a sample interview' }));
    expect(screen.getByText(/Mock interview summary · Sample speech/i)).toBeTruthy();
  });
});
