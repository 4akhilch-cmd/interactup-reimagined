/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import {
  encodeSharePathToken,
  decodeSharePathToken,
  renderCardSvg,
  renderSharePreviewHtml,
} from '../../src/core/card-params';
import { buildLinkedInCertUrl, renderVerifyHtml } from '../../src/core/certificate';
import {
  formatWeeklyCountdown,
  getIsoWeekIst,
  msUntilSundayEndIst,
  weekTopic,
} from '../../src/core/weekly-stage';
import { SpeakBooth } from '../../src/features/SpeakBooth/SpeakBooth';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('weekly-stage core', () => {
  it('computes ISO week in IST and returns the same deterministic topic across Mon–Sun', () => {
    const tuesday = new Date('2026-12-15T15:00:00+05:30');
    const sundayNight = new Date('2026-12-20T23:55:00+05:30');
    const nextMonday = new Date('2026-12-21T00:05:00+05:30');

    expect(getIsoWeekIst(tuesday)).toEqual({ isoYear: 2026, weekNumber: 51 });
    const w1 = weekTopic(tuesday);
    const w2 = weekTopic(sundayNight);
    const w3 = weekTopic(nextMonday);

    expect(w1.label).toBe('Week 51 stage');
    expect(w1.topic.id).toBe(w2.topic.id);
    expect(w3.weekNumber).toBe(52);
    expect(w3.label).toBe('Week 52 stage');
    expect(w3.topic.id).not.toBe(w1.topic.id);
  });

  it('computes countdown until Sunday 23:59 IST and formats d/h/m', () => {
    const sunEvening = new Date('2026-12-20T21:30:00+05:30');
    const ms = msUntilSundayEndIst(sunEvening);
    expect(formatWeeklyCountdown(ms)).toBe('2h 29m');

    const friMorning = new Date('2026-12-18T10:00:00+05:30');
    expect(formatWeeklyCountdown(msUntilSundayEndIst(friMorning))).toBe('2d 13h 59m');
    expect(formatWeeklyCountdown(45_000)).toBe('1m');
  });

  it('tags share card SVG, OG preview HTML, and certificate HTML with Week 51 stage', () => {
    const token = encodeSharePathToken({
      topicId: 'stage-2',
      score: 88,
      wpm: 132,
      fillers: 0,
      week: 51,
    });
    const decoded = decodeSharePathToken(token);
    expect(decoded.week).toBe(51);

    const svg = renderCardSvg(decoded);
    expect(svg).toContain('Week 51 stage');

    const ogHtml = renderSharePreviewHtml(decoded, 'https://interactup-woad.vercel.app');
    expect(ogHtml).toContain('Week 51 stage');

    const certPayload = { name: 'Asha Rao', date: '2026-12-15', score: 88, streak: 3, week: 51 };
    expect(renderVerifyHtml('valid', certPayload, 'IU-SB-TEST')).toContain('Week 51 stage');
    expect(buildLinkedInCertUrl(certPayload, 'IU-SB-TEST', 'https://interactup.in/v')).toContain(
      'Week+51+stage',
    );
  });
});

describe('<SpeakBooth /> weekly stage integration', () => {
  it('renders poster card above booth and tags completed weekly attempt', async () => {
    const user = userEvent.setup();
    render(<SpeakBooth />);

    const weekly = weekTopic();
    const card = screen.getByRole('complementary', { name: "This week's stage" });
    expect(card.textContent).toContain(weekly.label);
    expect(card.textContent).toContain('Ends Sun 23:59 IST');

    await user.click(screen.getByRole('button', { name: "Take this week's stage" }));
    expect(screen.getByRole('button', { name: `${weekly.label} active` })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Type instead' }));
    await user.type(
      screen.getByLabelText(/Type what you would say/i),
      'Taking this weekly stage builds real speaking momentum across India.',
    );
    await user.click(screen.getByRole('button', { name: 'Score my response' }));

    expect(screen.getByText(new RegExp(`${weekly.label} · InteractUp Speak Booth`))).toBeTruthy();
  });
});
