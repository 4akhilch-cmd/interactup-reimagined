/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NavBar } from '../../src/components/NavBar';
import { FIND_ITEMS, fuzzyScore, searchFindItems } from '../../src/core/findIndex';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('core/findIndex', () => {
  it('indexes programmes, competitions, sections, forms, partner PDF, and case study', () => {
    expect(FIND_ITEMS.length).toBeGreaterThanOrEqual(30);
    expect(searchFindItems('blueprint')[0]?.title).toMatch(/Blueprint Syndicate/i);
    expect(searchFindItems('case study')[0]?.href).toBe('/case-study');
    expect(searchFindItems('partner pdf')[0]?.href).toBe('/partners');
    expect(searchFindItems('ops console')[0]?.href).toBe('/ops');
    expect(searchFindItems('verify')[0]?.href).toBe('/verify');
    expect(searchFindItems('system health')[0]?.href).toBe('/api/health');
    expect(searchFindItems('hindi')[0]?.href).toBe('#booth');
    expect(searchFindItems('zzznotfound')).toHaveLength(0);
    expect(fuzzyScore('', FIND_ITEMS[0]!)).toBe(1);
    expect(
      fuzzyScore(
        'bp',
        FIND_ITEMS.find((i) => i.id === 'prog-blueprint')!,
      ),
    ).toBeGreaterThan(0);
  });
});

describe('<FindPalette /> via <NavBar />', () => {
  it('opens via Find button and keyboard shortcuts, navigates options, and closes on Escape', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<NavBar />);

    await user.click(screen.getByRole('button', { name: /Find anything/i }));
    const input = screen.getByRole('combobox');
    expect(input).toBeTruthy();

    await user.type(input, 'system health');
    await user.keyboard('{ArrowDown}{ArrowUp}{Enter}');
    expect(openSpy).toHaveBeenCalledWith('/api/health', '_blank', 'noopener,noreferrer');

    await user.keyboard('{Control>}k{/Control}');
    expect(screen.getByRole('combobox')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});
