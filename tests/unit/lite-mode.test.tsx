/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyLiteAttribute,
  detectLiteMode,
  LITE_MODE_STORAGE_KEY,
  persistLiteMode,
} from '../../src/core/lite-mode';
import { LiteModeBar } from '../../src/features/LiteModeBar/LiteModeBar';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset['lite'];
});

describe('core/lite-mode & <LiteModeBar />', () => {
  it('auto-enables on saveData or 2g/slow-2g and respects localStorage override', () => {
    expect(detectLiteMode({ saveData: true })).toBe(true);
    expect(detectLiteMode({ effectiveType: '2g' })).toBe(true);
    expect(detectLiteMode({ effectiveType: 'slow-2g' })).toBe(true);
    expect(detectLiteMode({ effectiveType: '4g', saveData: false })).toBe(false);

    persistLiteMode(true);
    expect(window.localStorage.getItem(LITE_MODE_STORAGE_KEY)).toBe('on');
    expect(detectLiteMode({ effectiveType: '4g' })).toBe(true);

    persistLiteMode(false);
    expect(detectLiteMode({ saveData: true })).toBe(false);

    applyLiteAttribute(true);
    expect(document.documentElement.dataset['lite']).toBe('true');
    applyLiteAttribute(false);
    expect(document.documentElement.dataset['lite']).toBeUndefined();
  });

  it('toggles Lite mode and displays the data-saver banner', async () => {
    const user = userEvent.setup();
    render(<LiteModeBar />);
    expect(screen.queryByText(/Lite mode is on/i)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Data-saver Lite mode' }));
    expect(screen.getByText('Lite mode is on — saving your data')).toBeTruthy();
    expect(document.documentElement.dataset['lite']).toBe('true');

    await user.click(screen.getByRole('button', { name: 'Turn off Lite mode' }));
    expect(screen.queryByText(/Lite mode is on/i)).toBeNull();
    expect(document.documentElement.dataset['lite']).toBeUndefined();
  });
});
