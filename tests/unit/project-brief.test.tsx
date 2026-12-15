/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LINKS } from '../../src/content/links';
import {
  buildBriefMessage,
  buildWhatsAppBriefUrl,
  CITY_CHOICES,
  validateProjectBrief,
} from '../../src/core/brief';
import { ProjectBriefBuilder } from '../../src/features/ProjectBriefBuilder/ProjectBriefBuilder';

afterEach(cleanup);

describe('core/brief', () => {
  it('validates input with Zod and composes an encoded wa.me URL', () => {
    expect(CITY_CHOICES).toContain('Delhi NCR');
    expect(CITY_CHOICES).toContain('Tier-2/3 hubs');

    const bad = validateProjectBrief({
      companyName: 'A',
      projectTrackId: 'unknown',
      cities: [],
      locations: '0',
      timeline: '',
      contactName: '',
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.companyName).toBeTruthy();
      expect(bad.errors.cities).toBeTruthy();
      expect(bad.errors.locations).toBeTruthy();
      expect(bad.errors.contactName).toBeTruthy();
    }

    const good = validateProjectBrief({
      companyName: 'Acme Retail',
      projectTrackId: 'mystery',
      cities: ['Delhi NCR', 'Tier-2/3 hubs'],
      locations: '1',
      timeline: 'This month',
      contactName: 'Rohan',
    });
    expect(good.ok).toBe(true);
    if (good.ok) {
      const msg = buildBriefMessage(good.data);
      expect(msg).toContain('Acme Retail');
      expect(msg).toContain('Mystery Audit');
      expect(msg).toContain('1 location');
      const url = buildWhatsAppBriefUrl(good.data);
      expect(url.startsWith(`${LINKS.whatsappTeam}?text=`)).toBe(true);
      expect(decodeURIComponent(url)).toContain('Rohan');
    }

    const customMsg = buildBriefMessage({
      companyName: 'Beta',
      projectTrackId: 'custom-id',
      cities: ['Mumbai'],
      locations: 5,
      timeline: 'This month',
      contactName: 'Dev',
    });
    expect(customMsg).toContain('custom-id');
    expect(customMsg).toContain('5 locations');
  });
});

describe('<ProjectBriefBuilder />', () => {
  it('shows inline errors including empty cities, then builds a wa.me link and handles clipboard states', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          delivered: true,
          whatsapp: `${LINKS.whatsappTeam}?text=Nova%20Consumer%20Campus%20Activation%2025%20locations`,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<ProjectBriefBuilder />);
    // Deselect default Delhi NCR so cities validation error triggers
    await user.click(screen.getByRole('button', { name: 'Delhi NCR' }));
    await user.click(screen.getByRole('button', { name: 'Generate WhatsApp brief' }));
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(3);

    await user.type(screen.getByLabelText('Company or brand name'), 'Nova Consumer');
    await user.selectOptions(screen.getByLabelText('Project type'), 'activation');
    await user.clear(screen.getByLabelText('Number of locations'));
    await user.type(screen.getByLabelText('Number of locations'), '25');
    await user.selectOptions(screen.getByLabelText('Target timeline'), 'Next quarter');
    await user.type(screen.getByLabelText('Your name'), 'Ananya');
    await user.click(screen.getByRole('button', { name: 'Mumbai' }));
    await user.click(screen.getByRole('button', { name: 'Tier-2/3 hubs' }));

    await user.click(screen.getByRole('button', { name: 'Generate WhatsApp brief' }));

    const waLink = screen.getByRole('link', {
      name: /Chat now on WhatsApp|Send brief on WhatsApp/i,
    });
    const href = waLink.getAttribute('href') ?? '';
    expect(href.startsWith(`${LINKS.whatsappTeam}?text=`)).toBe(true);
    expect(decodeURIComponent(href)).toContain('Nova Consumer');
    expect(decodeURIComponent(href)).toContain('Campus Activation');
    expect(decodeURIComponent(href)).toContain('25 locations');

    await user.click(screen.getByRole('button', { name: 'Copy brief' }));
    expect(writeText).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Brief copied!' })).toBeTruthy();

    // Clipboard rejection and missing clipboard branches
    writeText.mockRejectedValueOnce(new Error('denied'));
    await user.click(screen.getByRole('button', { name: 'Brief copied!' }));
    expect(screen.getByRole('button', { name: 'Copy brief' })).toBeTruthy();

    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    await user.click(screen.getByRole('button', { name: 'Copy brief' }));
    expect(screen.getByRole('button', { name: 'Copy brief' })).toBeTruthy();
  });

  it('pre-selects project track and focuses company input on iu:select-track event', async () => {
    render(<ProjectBriefBuilder />);
    const select = screen.getByLabelText<HTMLSelectElement>('Project type');
    const companyInput = screen.getByLabelText('Company or brand name');
    expect(select.value).toBe('mystery');

    await vi.waitFor(() => {
      window.dispatchEvent(new CustomEvent('iu:select-track', { detail: 'stock' }));
      expect(select.value).toBe('stock');
    });
    expect(document.activeElement).toBe(companyInput);

    window.dispatchEvent(new CustomEvent('iu:select-track', { detail: 'not-a-track' }));
    expect(select.value).toBe('stock');
  });
});
