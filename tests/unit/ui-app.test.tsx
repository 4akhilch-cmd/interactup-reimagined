/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { Footer } from '../../src/components/Footer';
import { NavBar } from '../../src/components/NavBar';
import { Section } from '../../src/components/Section';
import { LINKS } from '../../src/content/links';

afterEach(cleanup);

describe('<App /> shell', () => {
  it('renders landmarks, hero headline, all anchored sections and footer', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: /Start to be great\./i })).toBeTruthy();

    const expectedIds = [
      'stage',
      'lens',
      'booth',
      'programmes',
      'circle',
      'competitions',
      'colleges',
      'partners',
      'founders',
      'join',
    ];
    for (const id of expectedIds) {
      expect(document.getElementById(id)).toBeTruthy();
    }
  });

  it('clears an active audience from the nav pill', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?for=college');
    render(<App />);
    const pill = screen.getByRole('button', { name: /Viewing as College/i });
    await user.click(pill);
    expect(screen.queryByRole('button', { name: /Viewing as/i })).toBeNull();
  });
});

describe('<NavBar />', () => {
  it('opens mobile menu, traps Tab focus, and closes on Escape or backdrop click', async () => {
    const user = userEvent.setup();
    render(<NavBar />);
    const openBtn = screen.getByRole('button', { name: 'Open navigation menu' });
    await user.click(openBtn);

    const dialog = screen.getByRole('dialog', { name: 'Site navigation' });
    const closeBtn = within(dialog).getByRole('button', { name: 'Close navigation menu' });
    expect(document.activeElement).toBe(closeBtn);

    await user.keyboard('{Shift>}{Tab}{/Shift}');
    const links = within(dialog).getAllByRole('link');
    expect(document.activeElement).toBe(links[links.length - 1]);

    await user.keyboard('{Tab}');
    expect(document.activeElement).toBe(closeBtn);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(openBtn);

    await user.click(openBtn);
    const reopened = screen.getByRole('dialog', { name: 'Site navigation' });
    await user.click(reopened);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders and clears the audience pill when an audience is active', async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(<NavBar audience="college" onClearAudience={onClear} />);
    const pill = screen.getByRole('button', { name: /Viewing as College/i });
    await user.click(pill);
    expect(onClear).toHaveBeenCalledOnce();
  });
});

describe('<Section />', () => {
  it('renders with and without optional intro and className', () => {
    const { rerender } = render(
      <Section id="demo" eyebrow="Eyebrow" title="Title" className="custom">
        <p>Body</p>
      </Section>,
    );
    expect(document.getElementById('demo')?.className).toContain('custom');
    rerender(
      <Section id="demo2" eyebrow="Eyebrow" title="Title 2" intro="Intro text">
        <p>Body</p>
      </Section>,
    );
    expect(screen.getByText('Intro text')).toBeTruthy();
  });
});

describe('<Footer />', () => {
  it('renders every real link from LINKS in the application portal once opened', async () => {
    const user = userEvent.setup();
    render(<Footer />);
    await user.click(screen.getByRole('button', { name: /Open all 14 links/i }));
    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href'));
    for (const url of Object.values(LINKS)) {
      expect(hrefs).toContain(url);
    }
  });
});
