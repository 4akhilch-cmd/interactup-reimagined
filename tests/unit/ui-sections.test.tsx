/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CollegesStepper } from '../../src/components/CollegesStepper';
import { CompaniesShowcase } from '../../src/components/CompaniesShowcase';
import { CompetitionsStrip } from '../../src/components/CompetitionsStrip';
import { FoundersJourney } from '../../src/components/FoundersJourney';
import { MemberBenefits } from '../../src/components/MemberBenefits';
import { PARTNER_WAYS } from '../../src/components/PartnerModels';
import { Reveal } from '../../src/components/Reveal';
import {
  CAMPUS_BENEFITS,
  MEMBER_BENEFITS,
  OTHER_HUBS_LABEL,
} from '../../src/content/impact';
import { LINKS } from '../../src/content/links';
import { COMPETITIONS } from '../../src/content/programs';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: undefined,
  });
});

describe('<CompetitionsStrip />', () => {
  it('renders every Unstop competition with tag and registration link', () => {
    render(<CompetitionsStrip />);
    for (const comp of COMPETITIONS) {
      expect(screen.getByText(comp.name)).toBeTruthy();
      expect(screen.getByText(comp.tag)).toBeTruthy();
    }
    const links = screen.getAllByRole('link', { name: /Register on Unstop/i });
    expect(links).toHaveLength(COMPETITIONS.length);
  });
});

describe('<CollegesStepper />', () => {
  it('navigates campus benefits via click, accordion aria-expanded, buttons and keyboard arrows', async () => {
    const user = userEvent.setup();
    render(<CollegesStepper />);
    expect(screen.getAllByText(CAMPUS_BENEFITS[0]!.summary).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getAllByText(CAMPUS_BENEFITS[1]!.summary).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Previous/i }));
    expect(screen.getAllByText(CAMPUS_BENEFITS[0]!.summary).length).toBeGreaterThanOrEqual(1);

    const firstBtn = screen.getByRole('button', { name: /Campus Competitions/i });
    firstBtn.focus();
    await user.keyboard('{ArrowDown}');
    expect(
      screen.getByRole('button', { name: /R&D Integration/i }).getAttribute('aria-expanded'),
    ).toBe('true');
    await user.keyboard('{ArrowUp}');
    expect(firstBtn.getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: /Evolving Benefits/i }));
    expect(screen.getAllByText(CAMPUS_BENEFITS[6]!.summary).length).toBeGreaterThanOrEqual(1);

    expect(
      screen.getByRole('link', { name: /Start a chapter on your campus/i }).getAttribute('href'),
    ).toBe(LINKS.whatsappTeam);
    expect(
      screen.getByRole('link', { name: /New Delhi Immersion Edition/i }).getAttribute('href'),
    ).toBe(LINKS.immersionNewDelhi);
  });
});

describe('<CompaniesShowcase />', () => {
  it('renders 4 compact ways to partner, partner details link, and opens brief builder on track click', async () => {
    const user = userEvent.setup();
    const handler = vi.fn();
    window.addEventListener('iu:select-track', handler);

    render(<CompaniesShowcase />);
    for (const way of PARTNER_WAYS.slice(0, 4)) {
      expect(screen.getAllByText(way.title).length).toBeGreaterThanOrEqual(1);
    }
    expect(
      screen.getByRole('link', { name: /Full partner details/i }).getAttribute('href'),
    ).toBe('/partners');

    const wayButtons = screen.getAllByRole('button', { name: /Scope this track/i });
    await user.click(wayButtons[0]!);
    expect(handler).toHaveBeenCalledOnce();
    const evt = handler.mock.calls[0]?.[0] as CustomEvent<string>;
    expect(evt.detail).toBe(PARTNER_WAYS[0]!.trackId);

    await user.click(screen.getByRole('button', { name: /^Scope a project$/i }));
    expect(handler).toHaveBeenCalledTimes(2);
    window.removeEventListener('iu:select-track', handler);

    expect(screen.getAllByText('Delhi NCR').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Mumbai · Pune').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Bengaluru').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Kolkata').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(OTHER_HUBS_LABEL).length).toBeGreaterThanOrEqual(1);
  });
});

describe('<MemberBenefits />', () => {
  it('renders top 3 member benefits by default, expands to all 8, and links WhatsApp + member form', async () => {
    const user = userEvent.setup();
    render(<MemberBenefits />);
    expect(screen.getByText(MEMBER_BENEFITS[0]!.text)).toBeTruthy();
    expect(screen.getByText(MEMBER_BENEFITS[2]!.text)).toBeTruthy();
    expect(screen.queryByText(MEMBER_BENEFITS[7]!.text)).toBeNull();

    await user.click(screen.getByRole('button', { name: /See all 8/i }));
    for (const item of MEMBER_BENEFITS) {
      expect(screen.getByText(item.text)).toBeTruthy();
    }
    const soonCount = MEMBER_BENEFITS.filter((item) => item.soon).length;
    expect(screen.getAllByText('Coming soon')).toHaveLength(soonCount);
    expect(screen.getByRole('link', { name: /Join free on WhatsApp/i }).getAttribute('href')).toBe(
      LINKS.whatsappCommunity,
    );
    expect(screen.getByRole('link', { name: /Fill the member form/i }).getAttribute('href')).toBe(
      LINKS.memberSignupForm,
    );
  });
});

describe('<FoundersJourney />', () => {
  it('renders the 4-stage Idea -> Test -> Pitch -> Fund journey with real links', () => {
    render(<FoundersJourney />);
    expect(screen.getByText(/01 · Idea/i)).toBeTruthy();
    expect(screen.getByText(/02 · Test/i)).toBeTruthy();
    expect(screen.getByText(/03 · Pitch/i)).toBeTruthy();
    expect(screen.getByText(/04 · Fund/i)).toBeTruthy();
    expect(screen.getByText('Blueprint Syndicate')).toBeTruthy();
    expect(screen.getByText('Start-Up Group')).toBeTruthy();
    expect(screen.getByText('Connect Circle')).toBeTruthy();
  });
});

describe('<Reveal />', () => {
  it('renders plain container under reduced motion', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn(() => ({ matches: true }) as MediaQueryList),
    });
    render(
      <Reveal className="plain">
        <p>Visible</p>
      </Reveal>,
    );
    expect(screen.getByText('Visible')).toBeTruthy();
  });

  it('renders motion container when IntersectionObserver is available', () => {
    class FakeIO {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      writable: true,
      configurable: true,
      value: FakeIO,
    });
    render(
      <Reveal className="animated">
        <p>Animated</p>
      </Reveal>,
    );
    expect(screen.getByText('Animated')).toBeTruthy();
    Object.defineProperty(window, 'IntersectionObserver', {
      writable: true,
      configurable: true,
      value: undefined,
    });
  });
});
