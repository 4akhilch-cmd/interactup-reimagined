/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LINKS } from '../../src/content/links';
import { CampusEnquiry } from '../../src/features/CampusEnquiry/CampusEnquiry';
import { SharedCardBanner } from '../../src/features/SpeakBooth/SharedCardBanner';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
});

describe('<CampusEnquiry />', () => {
  it('validates input and shows WhatsApp fallback when webhook is not configured', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          delivered: false,
          whatsapp: `${LINKS.whatsappTeam}?text=Campus`,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(<CampusEnquiry />);
    await user.click(screen.getByRole('button', { name: 'Request a campus chapter' }));
    expect(screen.getByRole('status').textContent).toContain('Enter your name');

    await user.type(screen.getByLabelText('Your name'), 'Dr. Meera Nair');
    await user.type(screen.getByLabelText('Campus email'), 'meera@college.edu.in');
    await user.type(screen.getByLabelText('College / institution'), 'Xavier College');
    await user.type(screen.getByLabelText('City'), 'Pune');
    await user.type(
      screen.getByLabelText('What would you like to launch?'),
      'Official campus chapter and speaking showcase.',
    );
    await user.click(screen.getByRole('button', { name: 'Request a campus chapter' }));

    const waLink = await screen.findByRole('link', { name: 'Send on WhatsApp to finish' });
    expect(waLink.getAttribute('href')).toContain(LINKS.whatsappTeam);
  });

  it('shows confirmation copy when the inbox webhook delivers the enquiry', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          delivered: true,
          whatsapp: `${LINKS.whatsappTeam}?text=Delivered`,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    render(<CampusEnquiry />);
    await user.type(screen.getByLabelText('Your name'), 'Prof. Kabir Sen');
    await user.type(screen.getByLabelText('Campus email'), 'kabir@campus.edu.in');
    await user.type(screen.getByLabelText('What would you like to launch?'), 'Debate society.');
    const hp = screen.getByLabelText('Website');
    await user.type(hp, 'x');
    await user.clear(hp);
    await user.click(screen.getByRole('button', { name: 'Request a campus chapter' }));
    expect(await screen.findByText(/Campus chapter enquiry received/i)).toBeTruthy();
  });
});

describe('<SharedCardBanner />', () => {
  it('renders shared card when ?card= is present and dismisses on Try it yourself', async () => {
    const user = userEvent.setup();
    window.history.replaceState(
      null,
      '',
      '/?card=topicId%3Dstage-1%26score%3D91%26wpm%3D134%26fillers%3D0',
    );
    render(<SharedCardBanner />);
    const img = screen.getByRole('img', { name: /91 out of 100/i });
    expect(img.getAttribute('src')).toContain('/api/card?');

    await user.click(screen.getByRole('button', { name: /Try it yourself/i }));
    expect(screen.queryByRole('img', { name: /91 out of 100/i })).toBeNull();
  });
});
