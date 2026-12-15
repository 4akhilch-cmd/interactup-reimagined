/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../src/App';
import { UI_STRINGS } from '../../src/content/i18n';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  document.documentElement.lang = 'en';
});

describe('EN | हिं UI language toggle', () => {
  it('switches UI chrome to Hindi, updates <html lang>, and persists to localStorage', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.documentElement.lang).toBe('en');
    const hiBtn = screen.getByRole('button', { name: 'हिन्दी (Hindi)' });
    await user.click(hiBtn);

    expect(document.documentElement.lang).toBe('hi');
    expect(window.localStorage.getItem('iu-ui-lang')).toBe('hi');
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: `${UI_STRINGS.hi.heroTitleLead} ${UI_STRINGS.hi.heroTitleAccent}`,
      }),
    ).toBeTruthy();
    expect(screen.getByText(UI_STRINGS.hi.faqTitle)).toBeTruthy();
    expect(screen.getByText('स्टूडेंट')).toBeTruthy();
    const firstQ = Object.values(UI_STRINGS.hi.faqQuestions)[0] ?? '';
    const firstFaqBtn = await screen.findByRole(
      'button',
      { name: new RegExp(firstQ.slice(0, 12), 'i') },
      { timeout: 6000 },
    );
    await user.click(firstFaqBtn);
    expect(screen.getByText(/हाँ। InteractUp से जुड़ना 100% फ्री है/i)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(document.documentElement.lang).toBe('en');
  });

  it('initializes in Hindi when ?lang=hi is present in the URL', () => {
    window.history.replaceState(null, '', '/?lang=hi');
    render(<App />);
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByText(UI_STRINGS.hi.lensTitle)).toBeTruthy();
  });
});
