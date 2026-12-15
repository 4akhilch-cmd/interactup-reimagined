import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
] as const;

test('zero WCAG 2.2 AA axe violations and zero console errors on desktop', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message);
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForSelector('#stage-heading');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();

  expect(
    results.violations.map(
      (v) =>
        `${v.id}: ${v.nodes.map((n) => `${n.target.join(' ')} (${n.failureSummary ?? ''})`).join(' | ')}`,
    ),
  ).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('no horizontal overflow across 360, 768 and 1440 px viewports', async ({ page }) => {
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await page.waitForSelector('#stage-heading');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `overflow at ${vp.name}`).toBeLessThanOrEqual(1);
  }
});

test('audience lens updates hero and reorders sections in browser', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('radio', { name: /College/i }).click();
  await expect(page.getByRole('button', { name: /Viewing as College/i })).toBeVisible();
  const ordered = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('main > section')).map((s) => s.id);
    return ids.indexOf('colleges') < ids.indexOf('booth');
  });
  expect(ordered).toBe(true);
});

test('interactive hero map opens and closes city card by keyboard on phone and desktop', async ({
  page,
}) => {
  for (const vp of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto('/');
    const delhiBtn = page.getByRole('button', { name: /Delhi NCR: see what's on/i });
    await delhiBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Open to members across India', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(delhiBtn).toBeFocused();
  }
});

test('partner one-pager passes WCAG 2.2 AA and prints on exactly 1 A4 page', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/partners.html');
  await page.waitForSelector('h1');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);

  if (browserName === 'chromium') {
    const pdf = await page.pdf({ format: 'A4', printBackground: true });
    const text = pdf.toString('latin1');
    const pageMatches = text.match(/\/Type\s*\/Page\b(?!s)/g) ?? [];
    expect(pageMatches.length).toBe(1);
  }
});

test('case study judge page passes WCAG 2.2 AA and has keyboard before/after slider', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/case-study.html');
  await page.waitForSelector('h1');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);

  const slider = page.getByRole('slider', {
    name: /Compare old interactup\.in hero and reimagined hero/i,
  });
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('51');
});
