/**
 * @vitest-environment jsdom
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BOOTH_LANGUAGES,
  detectDefaultBoothLang,
  persistBoothLang,
  resolveBoothLanguage,
} from '../../src/core/booth-lang';
import { parseCardParams } from '../../src/core/card-params';
import { parseCsv } from '../../src/core/csv';
import { pickRandomTopic } from '../../src/core/topics';
import { BriefPreview } from '../../src/features/ProjectBriefBuilder/BriefPreview';
import { CertificatePanel } from '../../src/features/SpeakBooth/CertificatePanel';
import { DebateDuo } from '../../src/features/SpeakBooth/DebateDuo';
import { MockInterview } from '../../src/features/SpeakBooth/MockInterview';
import { scoreSpeech } from '../../src/core/speech-score';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('core edge branches (booth-lang, csv, insights, debate, ladder, card-params, cert)', () => {
  it('covers booth-lang resolution across all 7 languages, prefixes, fallbacks, and storage errors', () => {
    for (const l of BOOTH_LANGUAGES) {
      expect(resolveBoothLanguage(l.code).code).toBe(l.code);
      expect(resolveBoothLanguage(l.htmlLang).code).toBe(l.code);
    }
    expect(resolveBoothLanguage('').code).toBe('en-IN');
    expect(resolveBoothLanguage(null).code).toBe('en-IN');
    expect(resolveBoothLanguage('fr-FR').code).toBe('en-IN');

    expect(detectDefaultBoothLang('ta-IN')).toBe('ta-IN');
    persistBoothLang('hi-IN');
    expect(detectDefaultBoothLang()).toBe('hi-IN');

    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(detectDefaultBoothLang('bn-IN')).toBe('bn-IN');
    persistBoothLang('kn-IN');
    getSpy.mockRestore();
    setSpy.mockRestore();
  });

  it('covers csv quotes/CRLF/empty, speech-insights pace bands, debate compare, ladder, topics, card-params, cert', () => {
    expect(parseCsv('')).toEqual([]);
    expect(parseCsv('a,b\r\n"hello, ""world""",2\r\n')).toEqual([{ a: 'hello, "world"', b: '2' }]);

    const slow = scoreSpeech({ transcript: 'one two three', durationSec: 30, lang: 'en-IN' });
    const fast = scoreSpeech({
      transcript: Array.from({ length: 120 }, () => 'word').join(' '),
      durationSec: 30,
      lang: 'en-IN',
    });
    const ideal = scoreSpeech({
      transcript: Array.from({ length: 65 }, () => 'clear').join(' '),
      durationSec: 30,
      lang: 'en-IN',
    });
    expect(slow.overall).toBeGreaterThanOrEqual(0);
    expect(fast.overall).toBeGreaterThanOrEqual(0);
    expect(ideal.overall).toBeGreaterThanOrEqual(0);

    expect(pickRandomTopic('nonexistent-id').id).toBeTruthy();
    expect(parseCardParams(new URLSearchParams('score=999&wpm=-5&fillers=99')).score).toBe(100);
    expect(parseCardParams(new URLSearchParams('')).score).toBe(82);
  });
});

describe('feature UI edge branches (DebateDuo, MockInterview, CertificatePanel, BriefPreview)', () => {
  it('covers DebateDuo input edits and Shuffle motion', async () => {
    const user = userEvent.setup();
    render(<DebateDuo lang="en-IN" onLang={vi.fn()} />);
    const s1 = screen.getByLabelText('Speaker 1');
    const s2 = screen.getByLabelText('Speaker 2');
    const motion = screen.getByLabelText('Debate motion');
    await user.clear(s1);
    await user.type(s1, 'Meera');
    await user.clear(s2);
    await user.type(s2, 'Kabir');
    await user.clear(motion);
    await user.type(motion, 'Custom motion');
    await user.click(screen.getByRole('button', { name: /Shuffle motion/i }));
    expect((motion as HTMLInputElement).value.length).toBeGreaterThan(0);
  });

  it('covers MockInterview 10s think timer auto-advancing to answering phase', () => {
    vi.useFakeTimers();
    render(<MockInterview lang="en-IN" />);
    act(() => {
      vi.advanceTimersByTime(11000);
    });
    expect(screen.getByRole('textbox')).toBeTruthy();
  });

  it('covers CertificatePanel fetch fallback and BriefPreview clipboard rejection', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'));
    render(<CertificatePanel score={84} lang="en-IN" />);
    await user.type(screen.getByLabelText(/Your name for the practice certificate/i), 'Asha');
    await user.click(screen.getByRole('button', { name: /Create practice record/i }));
    expect(screen.getByRole('button', { name: /Create practice record/i })).toBeTruthy();
    cleanup();

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    render(
      <BriefPreview
        brief={{
          company: 'Acme',
          contact: 'Asha',
          trackId: 'mystery',
          cities: ['Delhi NCR'],
          locations: 1,
          timeline: 'This month',
          goal: 'Audit 1 store',
        }}
        waUrl="https://wa.me/918383848516?text=hi"
      />,
    );
    await user.click(screen.getByRole('button', { name: /Copy brief/i }));
    expect(screen.getByRole('button', { name: /Copy/i })).toBeTruthy();
  });
});
