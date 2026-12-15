/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { AUDIENCE_SUBLINES } from '../../src/components/HeroStage';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
});

describe('<AudienceLens /> integration', () => {
  it('selects an audience door, updates hero sub-line, reorders sections, and resets', async () => {
    const user = userEvent.setup();
    render(<App />);

    const collegeRadio = screen.getByRole('radio', { name: /College/i });
    await user.click(collegeRadio);

    expect(collegeRadio.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText(AUDIENCE_SUBLINES.college)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Viewing as College/i })).toBeTruthy();

    const sections = Array.from(document.querySelectorAll('main > section')).map((s) => s.id);
    expect(sections[0]).toBe('stage');
    expect(sections[1]).toBe('lens');
    expect(sections[2]).toBe('colleges');

    await user.click(screen.getByRole('button', { name: /Reset to default view/i }));
    const resetSections = Array.from(document.querySelectorAll('main > section')).map((s) => s.id);
    expect(resetSections[2]).toBe('booth');
    expect(document.getElementById('member-benefits')).toBeTruthy();

    await user.click(screen.getByRole('radio', { name: /Company/i }));
    const partnerSections = Array.from(document.querySelectorAll('main > section')).map(
      (s) => s.id,
    );
    expect(partnerSections[2]).toBe('partners');
    expect(document.getElementById('member-benefits')).toBeNull();
  });

  it('supports keyboard arrow navigation inside the radio group', async () => {
    const user = userEvent.setup();
    render(<App />);

    const studentRadio = screen.getByRole('radio', { name: /Student/i });
    studentRadio.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /College/i }).getAttribute('aria-checked')).toBe(
      'true',
    );
    await user.keyboard('{ArrowLeft}');
    expect(studentRadio.getAttribute('aria-checked')).toBe('true');
  });
});
