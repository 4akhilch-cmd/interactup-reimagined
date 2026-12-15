/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { ComfortButton } from '../../src/components/ComfortPanel';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset['textSize'];
  delete document.documentElement.dataset['contrast'];
  delete document.documentElement.dataset['motion'];
  delete document.documentElement.dataset['spacing'];
});

describe('<ComfortButton /> Aa accessibility panel', () => {
  it('toggles text size, high contrast, reduce motion, readable spacing, and resets', async () => {
    const user = userEvent.setup();
    render(<ComfortButton />);

    await user.click(screen.getByRole('button', { name: /Accessibility and reading comfort/i }));
    await user.click(screen.getByRole('button', { name: '130%' }));
    await user.click(screen.getByRole('switch', { name: /High contrast/i }));
    await user.click(screen.getByRole('switch', { name: /Reduce motion/i }));
    await user.click(screen.getByRole('switch', { name: /Readable spacing/i }));

    expect(document.documentElement.dataset['textSize']).toBe('130');
    expect(document.documentElement.dataset['contrast']).toBe('high');
    expect(document.documentElement.dataset['motion']).toBe('reduce');
    expect(document.documentElement.dataset['spacing']).toBe('readable');

    await user.click(screen.getByRole('button', { name: /Reset defaults/i }));
    expect(document.documentElement.dataset['textSize']).toBe('100');
    expect(document.documentElement.dataset['contrast']).toBeUndefined();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
