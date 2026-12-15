/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LINKS } from '../../src/content/links';
import { matchPrograms, QUIZ_QUESTIONS } from '../../src/core/match';
import { CircleQuiz } from '../../src/features/CircleQuiz/CircleQuiz';
import { AudienceProvider } from '../../src/hooks/useAudience';

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(cleanup);

describe('core/match', () => {
  it('returns top 3 deterministic programmes with reasons and suggested audience', () => {
    expect(QUIZ_QUESTIONS).toHaveLength(3);

    const builder = matchPrograms({ goal: 'build', style: 'real-work', time: 'deep' });
    expect(builder.matches).toHaveLength(3);
    expect(builder.suggestedAudience).toBe('founder');
    const ids = builder.matches.map((m) => m.program.id);
    expect(ids).toContain('blueprint');
    expect(ids).toContain('live-projects');
    expect(builder.matches.every((m) => m.why.length > 0)).toBe(true);

    const speaker = matchPrograms({ goal: 'speak', style: 'stage-live', time: 'light' });
    expect(speaker.suggestedAudience).toBe('student');
    expect(speaker.matches[0]?.program.id).toBe('fluency');

    const fallback = matchPrograms({ goal: 'unknown', style: 'unknown', time: 'unknown' });
    expect(fallback.suggestedAudience).toBe('student');
    expect(fallback.matches).toHaveLength(3);
  });
});

describe('<CircleQuiz />', () => {
  it('walks through 3 questions with Back support, sets unset audience, and renders 3 results', async () => {
    const user = userEvent.setup();
    render(
      <AudienceProvider>
        <CircleQuiz />
      </AudienceProvider>,
    );

    expect(screen.getByText('What do you want most?')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Launch a startup/i }));

    expect(screen.getByText('How do you like to grow?')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('What do you want most?')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Launch a startup/i }));
    await user.click(screen.getByRole('button', { name: /Hands-on execution/i }));
    await user.click(screen.getByRole('button', { name: /6\+ hours/i }));

    expect(screen.getByText('Your top 3 InteractUp circles')).toBeTruthy();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Join the community' }).getAttribute('href')).toBe(
      LINKS.whatsappCommunity,
    );
    expect(window.localStorage.getItem('iu-audience')).toBe('founder');

    await user.click(screen.getByRole('button', { name: 'Retake quiz' }));
    expect(screen.getByText('What do you want most?')).toBeTruthy();
  });

  it('preserves an already-selected audience after finishing the quiz', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?for=company');
    render(
      <AudienceProvider>
        <CircleQuiz />
      </AudienceProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Speak with confidence/i }));
    await user.click(screen.getByRole('button', { name: /Live stages/i }));
    await user.click(screen.getByRole('button', { name: /1–2 hours/i }));

    expect(window.localStorage.getItem('iu-audience')).toBe('company');
  });
});
