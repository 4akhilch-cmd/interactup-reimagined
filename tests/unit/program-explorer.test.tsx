/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PROGRAMS } from '../../src/content/programs';
import { filterPrograms, getTrackLabel, TRACK_OPTIONS } from '../../src/core/filter-programs';
import { ProgramExplorer } from '../../src/features/ProgramExplorer/ProgramExplorer';
import { AudienceProvider } from '../../src/hooks/useAudience';

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(cleanup);

describe('core/filter-programs', () => {
  it('filters by track and optional audience lens', () => {
    expect(TRACK_OPTIONS).toHaveLength(5);
    expect(getTrackLabel('stage')).toBe('Soft Skills & Stage');

    const all = filterPrograms(PROGRAMS, { track: 'all', audience: null, onlyForMe: false });
    expect(all).toHaveLength(PROGRAMS.length);

    const stage = filterPrograms(PROGRAMS, { track: 'stage', audience: null, onlyForMe: false });
    expect(stage.every((p) => p.track === 'stage')).toBe(true);

    const founderOnly = filterPrograms(PROGRAMS, {
      track: 'all',
      audience: 'founder',
      onlyForMe: true,
    });
    expect(founderOnly.length).toBeGreaterThan(0);
    expect(founderOnly.every((p) => p.audiences.includes('founder'))).toBe(true);
  });
});

describe('<ProgramExplorer />', () => {
  it('renders all 13 programmes, filters by track, and opens apply links safely', async () => {
    const user = userEvent.setup();
    render(
      <AudienceProvider>
        <ProgramExplorer />
      </AudienceProvider>,
    );

    expect(screen.getByRole('status').textContent).toContain(`Showing ${String(PROGRAMS.length)}`);
    expect(screen.getAllByRole('img')).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Only for me' }).hasAttribute('disabled')).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Execution & Startups' }));
    const startupCount = PROGRAMS.filter((p) => p.track === 'startups').length;
    expect(screen.getByRole('status').textContent).toContain(`Showing ${String(startupCount)}`);

    const applyLink = screen.getByRole('link', { name: /Apply for Blueprint Syndicate/i });
    expect(applyLink.getAttribute('target')).toBe('_blank');
    expect(applyLink.getAttribute('rel')).toContain('noopener');
  });

  it('filters by active audience with Only for me and recovers from empty matches', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?for=college');
    render(
      <AudienceProvider>
        <ProgramExplorer />
      </AudienceProvider>,
    );

    const mineBtn = screen.getByRole('button', { name: 'Only for me (Colleges)' });
    await user.click(mineBtn);
    const collegeCount = PROGRAMS.filter((p) => p.audiences.includes('college')).length;
    expect(screen.getByRole('status').textContent).toContain(`Showing ${String(collegeCount)}`);

    await user.click(screen.getByRole('button', { name: 'Hard Skills & Careers' }));
    expect(screen.getByText(/No programmes match/i)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Show all programmes' }));
    expect(screen.getByRole('status').textContent).toContain(`Showing ${String(PROGRAMS.length)}`);
  });
});
