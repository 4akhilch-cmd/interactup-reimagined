/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BOOTH_LANG_STORAGE_KEY,
  BOOTH_LANGUAGES,
  detectDefaultBoothLang,
  persistBoothLang,
  resolveBoothLanguage,
} from '../../src/core/booth-lang';
import {
  buildCoachPrompt,
  buildRulesCoachFallback,
  CoachRequestSchema,
} from '../../src/core/coach-prompt';
import { formatShareText, scoreSpeech, tokenizeWords } from '../../src/core/speech-score';
import { SPEAK_TOPICS } from '../../src/core/topics';
import { SpeakBooth } from '../../src/features/SpeakBooth/SpeakBooth';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('core/booth-lang & Intl.Segmenter multilingual scoring', () => {
  it('counts words accurately with Intl.Segmenter for Hindi and Tamil samples', () => {
    const hindi = 'आज मंच पर बोलना हर छात्र के लिए आत्मविश्वास बढ़ाता है।';
    expect(tokenizeWords(hindi, 'hi-IN')).toHaveLength(11);

    const tamil = 'மேடையில் பேசுவது மாணவர்களுக்கு தன்னம்பிக்கை தரும்.';
    expect(tokenizeWords(tamil, 'ta-IN')).toHaveLength(5);

    const hiScore = scoreSpeech({
      transcript: 'मतलब आज मंच पर बोलना अच्छा अनुभव है।',
      durationSeconds: 10,
      lang: 'hi-IN',
    });
    expect(hiScore.wordCount).toBe(8);
    expect(hiScore.wpm).toBe(48);
    expect(hiScore.fillerSupport).toBe('hint');
    expect(hiScore.fillerCount).toBe(2);

    const taScore = scoreSpeech({
      transcript: tamil,
      durationSeconds: 10,
      lang: 'ta-IN',
    });
    expect(taScore.wordCount).toBe(5);
    expect(taScore.wpm).toBe(30);
    expect(taScore.fillerSupport).toBe('none');
    expect(taScore.fillerCount).toBe(0);
    expect(formatShareText(SPEAK_TOPICS[0]!, taScore)).not.toContain('Fillers:');
  });

  it('detects browser language, persists selection to iu-booth-lang, and falls back to en-IN', () => {
    expect(BOOTH_LANGUAGES).toHaveLength(7);
    expect(resolveBoothLanguage('ta').code).toBe('ta-IN');
    expect(resolveBoothLanguage('kn-IN').code).toBe('kn-IN');
    expect(resolveBoothLanguage('fr-FR').code).toBe('en-IN');
    expect(detectDefaultBoothLang('hi-IN')).toBe('hi-IN');

    persistBoothLang('te-IN');
    expect(window.localStorage.getItem(BOOTH_LANG_STORAGE_KEY)).toBe('te-IN');
    expect(detectDefaultBoothLang('en-US')).toBe('te-IN');
  });

  it('accepts lang in CoachRequestSchema and includes language instruction in coach prompt', () => {
    const parsed = CoachRequestSchema.safeParse({
      topic: 'Why start before you feel ready?',
      transcript: 'मंच पर बोलने से आत्मविश्वास बढ़ता है।',
      durationSec: 20,
      lang: 'hi-IN',
      metrics: { wpm: 90, fillerCount: 0, wordCount: 7, longestPauseSeconds: 1 },
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const prompt = buildCoachPrompt(parsed.data);
    expect(prompt).toContain('Hindi');
    expect(prompt).toContain('हिन्दी');
    expect(prompt).toContain('hi-IN');

    const rules = buildRulesCoachFallback(parsed.data);
    expect(rules.nextDrill).toBe('Detailed AI feedback appears here when the coach is on.');
  });
});

describe('<SpeakBooth /> multilingual picker & accessibility', () => {
  it('renders an accessible radiogroup with lang attributes, persists choice, and shows honest filler note for Tamil', async () => {
    const user = userEvent.setup();
    render(<SpeakBooth />);

    const group = screen.getByRole('radiogroup', { name: 'Speaking language' });
    expect(group).toBeTruthy();

    const hindiBtn = screen.getByRole('radio', { name: /Hindi/i });
    expect(hindiBtn.getAttribute('lang')).toBe('hi');

    await user.click(hindiBtn);
    expect(hindiBtn.getAttribute('aria-checked')).toBe('true');
    expect(window.localStorage.getItem(BOOTH_LANG_STORAGE_KEY)).toBe('hi-IN');
    expect(screen.getByText(/Answer in/i).textContent).toContain('हिन्दी');

    // Keyboard ArrowRight moves from Hindi -> Tamil
    hindiBtn.focus();
    await user.keyboard('{ArrowRight}');
    const tamilBtn = screen.getByRole('radio', { name: /Tamil/i });
    expect(tamilBtn.getAttribute('aria-checked')).toBe('true');
    expect(tamilBtn.getAttribute('lang')).toBe('ta');

    // Typed Tamil response shows honest filler check message
    await user.click(screen.getByRole('button', { name: 'Type instead' }));
    await user.type(
      screen.getByLabelText(/Type what you would say/i),
      'மேடையில் பேசுவது மாணவர்களுக்கு தன்னம்பிக்கை தரும்',
    );
    await user.click(screen.getByRole('button', { name: 'Score my response' }));
    expect(screen.getByText(/Filler check is English & Hindi only for now/i)).toBeTruthy();
  });
});
