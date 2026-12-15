import { describe, expect, it } from 'vitest';
import {
  FILLER_WORDS,
  formatShareText,
  scoreSpeech,
  segmentTranscript,
  tokenizeWords,
} from '../../src/core/speech-score';
import { pickRandomTopic, SPEAK_TOPICS } from '../../src/core/topics';

describe('core/topics', () => {
  it('provides 30 unique prompts and avoids repeating the current topic', () => {
    expect(SPEAK_TOPICS).toHaveLength(30);
    const ids = new Set(SPEAK_TOPICS.map((t) => t.id));
    expect(ids.size).toBe(30);

    const first = pickRandomTopic(undefined, () => 0);
    expect(first.id).toBe(SPEAK_TOPICS[0]!.id);

    const next = pickRandomTopic(first.id, () => 0);
    expect(next.id).not.toBe(first.id);
  });
});

describe('core/speech-score', () => {
  it('tokenizes words and highlights filler words and phrases', () => {
    expect(FILLER_WORDS).toContain('you know');
    expect(tokenizeWords("Um, you know, I'm basically ready!")).toEqual([
      'um',
      'you',
      'know',
      "i'm",
      'basically',
      'ready',
    ]);
    expect(segmentTranscript('')).toEqual([]);

    const segments = segmentTranscript('Um, you know, leaders listen actually.');
    const fillers = segments.filter((s) => s.isFiller).map((s) => s.text.toLowerCase());
    expect(fillers).toEqual(['um', 'you know', 'actually']);
  });

  it('returns zero scores and starter tips for empty speech', () => {
    const res = scoreSpeech({ transcript: '   ', durationSeconds: 30 });
    expect(res.overall).toBe(0);
    expect(res.fluency).toBe(0);
    expect(res.clarity).toBe(0);
    expect(res.confidence).toBe(0);
    expect(res.wpm).toBe(0);
    expect(res.tips).toHaveLength(2);
  });

  it('scores strong, well-paced, filler-free speech highly', () => {
    const strong =
      'Public speaking transforms students because clarity builds trust in every room. ' +
      'Last semester our campus chapter hosted forty first-year speakers who arrived nervous ' +
      'and left pitching bold community projects with poise. ' +
      'When you open with one honest story, structure two concrete insights, and pause with ' +
      'purpose before your closing line, any audience leans forward and remembers your message.';
    const res = scoreSpeech({
      transcript: strong,
      durationSeconds: 30,
      longestPauseSeconds: 1.2,
    });
    expect(res.wordCount).toBeGreaterThanOrEqual(55);
    expect(res.wpm).toBeGreaterThanOrEqual(115);
    expect(res.wpm).toBeLessThanOrEqual(155);
    expect(res.fillerCount).toBe(0);
    expect(res.overall).toBeGreaterThanOrEqual(85);
    expect(res.tips).toHaveLength(2);
  });

  it('penalises fillers, rushing, slow pace, long pauses and repetition with targeted tips', () => {
    const rushFillers = scoreSpeech({
      transcript:
        'Um like basically actually you know right so we build fast fast fast fast fast ' +
        'fast fast fast fast fast fast fast fast fast fast fast fast fast fast fast fast',
      durationSeconds: 10,
      longestPauseSeconds: 4.2,
    });
    expect(rushFillers.fillerCount).toBeGreaterThanOrEqual(6);
    expect(rushFillers.wpm).toBeGreaterThan(155);
    expect(rushFillers.tips[0]).toContain('filler');
    expect(rushFillers.tips[1]).toContain('rushing');

    const slowShort = scoreSpeech({
      transcript: 'Hello team we should start early.',
      durationSeconds: 30,
      longestPauseSeconds: 4.0,
    });
    expect(slowShort.wpm).toBeLessThan(115);
    expect(slowShort.tips[0]).toContain('lift your energy');
    expect(slowShort.tips[1]).toContain('longest pause');

    const repeated = scoreSpeech({
      transcript: 'work work work work work work work work work work work work work work work',
      durationSeconds: 7,
    });
    expect(repeated.uniqueRatio).toBeLessThan(0.55);
    expect(repeated.tips.some((t) => t.includes('Vary your verbs'))).toBe(true);
  });

  it('formats a clean share summary', () => {
    const topic = SPEAK_TOPICS[0]!;
    const score = scoreSpeech({
      transcript: 'Clear speaking helps every student lead with confidence.',
      durationSeconds: 10,
    });
    const text = formatShareText(topic, score);
    expect(text).toContain(String(score.overall));
    expect(text).toContain(topic.prompt);
    expect(text).toContain('WPM');
  });
});
