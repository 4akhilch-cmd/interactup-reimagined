/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { FaqSection } from '../../src/components/FaqSection';
import { FAQ_ITEMS } from '../../src/content/faq';

afterEach(cleanup);

describe('<FaqSection /> & FAQPage JSON-LD', () => {
  it('toggles accordion items cleanly with aria-expanded', async () => {
    const user = userEvent.setup();
    render(<FaqSection />);
    const first = screen.getByRole('button', { name: new RegExp(FAQ_ITEMS[0]!.question, 'i') });
    expect(first.getAttribute('aria-expanded')).toBe('false');
    await user.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(FAQ_ITEMS[0]!.answer)).toBeTruthy();

    const second = screen.getByRole('button', { name: new RegExp(FAQ_ITEMS[1]!.question, 'i') });
    await user.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('true');
    expect(first.getAttribute('aria-expanded')).toBe('false');

    await user.click(second);
    expect(second.getAttribute('aria-expanded')).toBe('false');

    await user.click(screen.getByRole('button', { name: /See all 7 questions/i }));
    expect(
      screen.getByRole('button', { name: new RegExp(FAQ_ITEMS[6]!.question, 'i') }),
    ).toBeTruthy();
  });

  it('keeps public/faq.jsonld strictly in sync with src/content/faq.ts', () => {
    const raw = readFileSync(resolve(process.cwd(), 'public/faq.jsonld'), 'utf8');
    const json = JSON.parse(raw) as {
      '@type': string;
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    expect(json['@type']).toBe('FAQPage');
    expect(json.mainEntity).toHaveLength(FAQ_ITEMS.length);
    FAQ_ITEMS.forEach((item, idx) => {
      expect(json.mainEntity[idx]?.name).toBe(item.question);
      expect(json.mainEntity[idx]?.acceptedAnswer.text).toBe(item.answer);
    });
  });
});
