/**
 * @vitest-environment jsdom
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LINKS } from '../../src/content/links';
import { SpeakBooth } from '../../src/features/SpeakBooth/SpeakBooth';
import {
  extractTranscriptFromEvent,
  shareOrCopy,
  startMicMeter,
  triggerHaptic,
  type SpeechErrorEventLike,
  type SpeechRecognitionLike,
  type SpeechResultEventLike,
} from '../../src/lib/speech-browser';

class MockSpeechRecognition implements SpeechRecognitionLike {
  static lastInstance: MockSpeechRecognition | null = null;
  static shouldThrowOnStart = false;
  lang = '';
  continuous = false;
  interimResults = false;
  onresult: ((event: SpeechResultEventLike) => void) | null = null;
  onerror: ((event: SpeechErrorEventLike) => void) | null = null;
  onend: (() => void) | null = null;
  stopped = false;

  constructor() {
    MockSpeechRecognition.lastInstance = this;
  }

  start(): void {
    if (MockSpeechRecognition.shouldThrowOnStart) {
      throw new Error('start failed');
    }
  }

  stop(): void {
    this.stopped = true;
  }

  abort(): void {
    this.stopped = true;
  }

  emitResult(text: string): void {
    this.onresult?.({
      results: {
        length: 1,
        0: { length: 1, 0: { transcript: text } },
      },
    });
  }

  emitError(error: string): void {
    this.onerror?.({ error });
  }
}

function setWebkitSpeech(ctor: unknown): void {
  Object.defineProperty(window, 'webkitSpeechRecognition', {
    configurable: true,
    writable: true,
    value: ctor,
  });
}

beforeEach(() => {
  MockSpeechRecognition.lastInstance = null;
  MockSpeechRecognition.shouldThrowOnStart = false;
  setWebkitSpeech(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('lib/speech-browser', () => {
  it('extracts transcript and handles share/clipboard fallbacks', async () => {
    const joined = extractTranscriptFromEvent({
      results: {
        length: 2,
        0: { length: 1, 0: { transcript: 'Hello' } },
        1: { length: 1, 0: { transcript: 'world' } },
      },
    });
    expect(joined).toBe('Hello world');

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    expect(await shareOrCopy('hi')).toBe('shared');

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn().mockRejectedValue(new Error('cancel')),
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    expect(await shareOrCopy('hi')).toBe('copied');

    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    expect(await shareOrCopy('hi')).toBe('unavailable');

    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    expect(await shareOrCopy('hi')).toBe('unavailable');

    const vibrate = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate });
    triggerHaptic(20);
    expect(vibrate).toHaveBeenCalledWith(20);
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
    expect(() => {
      triggerHaptic(20);
    }).not.toThrow();
  });

  it('starts and stops the Web Audio mic meter when available and returns null otherwise', async () => {
    expect(await startMicMeter(vi.fn())).toBeNull();

    const stopTrack = vi.fn();
    const close = vi.fn().mockResolvedValue(undefined);
    const getByteFrequencyData = vi.fn((arr: Uint8Array) => {
      arr.fill(120);
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] }),
      },
    });
    class FakeAudioContext {
      createMediaStreamSource(): { connect: ReturnType<typeof vi.fn> } {
        return { connect: vi.fn() };
      }
      createAnalyser(): {
        fftSize: number;
        frequencyBinCount: number;
        getByteFrequencyData: typeof getByteFrequencyData;
      } {
        return { fftSize: 64, frequencyBinCount: 32, getByteFrequencyData };
      }
      close = close;
    }
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(42);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);

    const onLevels = vi.fn();
    const handle = await startMicMeter(onLevels);
    expect(handle).not.toBeNull();
    expect(onLevels).toHaveBeenCalled();
    handle?.stop();
    expect(stopTrack).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    expect(await startMicMeter(vi.fn())).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('<SpeakBooth />', () => {
  it('shuffles topics and scores a typed response with fillers highlighted and share/coach CTAs', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });

    render(<SpeakBooth />);
    expect(screen.getByText(/Your voice never leaves your browser/i)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'New topic' }));
    await user.click(screen.getByRole('button', { name: 'Type instead' }));

    const input = screen.getByLabelText(/Type what you would say/i);
    await user.type(
      input,
      'Um, like, campus clubs help students speak clearly and lead real projects.',
    );
    await user.click(screen.getByRole('button', { name: 'Score my response' }));

    expect(screen.getByText('out of 100')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Fluency' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Get coached free' }).getAttribute('href')).toBe(
      LINKS.fluencyCoachingForm,
    );

    await user.click(screen.getByRole('button', { name: 'Share your score' }));
    expect(screen.getByRole('button', { name: 'Score copied!' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Share my card' }));
    expect(screen.getByRole('button', { name: 'Card link copied!' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Try another topic' }));
    expect(screen.getByRole('button', { name: 'Type instead' })).toBeTruthy();
  });

  it('renders AI coach badge when /api/coach responds with source ai', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          source: 'ai',
          strengths: ['Strong opener', 'Confident cadence'],
          fixes: ['Add one campus example', 'Pause before the close'],
          nextDrill: 'Hold a 1-second silent pause before your final sentence.',
          rewrite: 'Real confidence begins the moment you step onto the mic.',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<SpeakBooth />);
    await user.click(screen.getByRole('button', { name: 'Type instead' }));
    await user.type(
      screen.getByLabelText(/Type what you would say/i),
      'Real confidence starts when you step onto the mic and share a clear story.',
    );
    await user.click(screen.getByRole('button', { name: 'Score my response' }));

    expect(await screen.findByText('AI coach')).toBeTruthy();
    expect(screen.getByText('Strong opener')).toBeTruthy();
    vi.restoreAllMocks();
  });

  it('falls back to typed mode when Web Speech API is absent', async () => {
    const user = userEvent.setup();
    render(<SpeakBooth />);
    await user.click(screen.getByRole('button', { name: 'Start speaking challenge' }));
    expect(screen.getByRole('status').textContent).toContain("can't listen here");
    expect(screen.getByLabelText(/Type what you would say/i)).toBeTruthy();
  });

  it('runs 3-2-1 countdown, captures live en-IN transcript and scores on stop', () => {
    vi.useFakeTimers();
    setWebkitSpeech(MockSpeechRecognition);
    render(<SpeakBooth />);

    fireEvent.click(screen.getByRole('button', { name: 'Start 30s mic challenge' }));
    expect(screen.getByText('3')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText('2')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText('1')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    const rec = MockSpeechRecognition.lastInstance;
    expect(rec).not.toBeNull();
    expect(rec?.lang).toBe('en-IN');

    act(() => {
      rec?.emitResult('Leaders listen first and speak with purpose.');
    });
    expect(screen.getByText('Leaders listen first and speak with purpose.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Finish & score now' }));
    expect(screen.getByText('out of 100')).toBeTruthy();
  });

  it('switches to typed fallback if mic permission is denied during capture', () => {
    vi.useFakeTimers();
    setWebkitSpeech(MockSpeechRecognition);
    render(<SpeakBooth />);

    fireEvent.click(screen.getByRole('button', { name: 'Start 30s mic challenge' }));
    for (let i = 0; i < 4; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    act(() => {
      MockSpeechRecognition.lastInstance?.emitError('not-allowed');
    });
    expect(screen.getByRole('status').textContent).toContain("can't listen here");
    expect(screen.getByLabelText(/Type what you would say/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: 'Type instead' })).toBeTruthy();
  });

  it('handles start failure, Web Share success/unavailable, and timer completion', async () => {
    vi.useFakeTimers();
    setWebkitSpeech(MockSpeechRecognition);
    MockSpeechRecognition.shouldThrowOnStart = true;
    render(<SpeakBooth />);

    fireEvent.click(screen.getByRole('button', { name: 'Start 30s mic challenge' }));
    for (let i = 0; i < 4; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(screen.getByRole('status').textContent).toContain("can't listen here");

    MockSpeechRecognition.shouldThrowOnStart = false;
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start 30s mic challenge' }));
    for (let i = 0; i < 35; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
        if (i === 4) MockSpeechRecognition.lastInstance?.emitResult('Speaking clearly on stage.');
      });
    }
    expect(screen.getByText('out of 100')).toBeTruthy();

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share your score' }));
      await Promise.resolve();
    });
    expect(screen.getByRole('button', { name: 'Shared!' })).toBeTruthy();

    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Shared!' }));
      await Promise.resolve();
    });
    expect(screen.getByRole('button', { name: 'Copy unavailable in this browser' })).toBeTruthy();
  });
});
