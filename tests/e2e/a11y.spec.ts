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
  await page.goto('/case-study');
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

test('60-second guided tour completes all 6 steps cleanly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?tour=1');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Step 1 / 6')).toBeVisible();
  for (let i = 1; i < 6; i += 1) {
    await dialog.getByRole('button', { name: /Next/i }).click();
    await expect(dialog.getByText(`Step ${String(i + 1)} / 6`)).toBeVisible();
  }
  await dialog.getByRole('button', { name: /Finish tour/i }).click();
  await expect(dialog).toHaveCount(0);
});

test('comfort panel passes WCAG 2.2 AA with all four accessibility modes enabled', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');
  await page
    .getByRole('button', { name: /Accessibility and reading comfort/i })
    .first()
    .click();
  await page.getByRole('button', { name: '130%' }).click();
  await page.getByRole('switch', { name: /High contrast/i }).click();
  await page.getByRole('switch', { name: /Reduce motion/i }).click();
  await page.getByRole('switch', { name: /Readable spacing/i }).click();
  await page.keyboard.press('Escape');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('prerendered programme pages pass WCAG 2.2 AA and link to apply + related', async ({
  page,
}) => {
  for (const slug of ['core', 'blueprint']) {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto(`/programmes/${slug}`);
    await page.waitForSelector('h1');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible();
  }
});

test('Speak Booth mode tabs expose proper tablist/tabpanel ARIA semantics', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/');
  await page.evaluate(() => document.getElementById('booth')?.scrollIntoView({ block: 'start' }));
  const tablist = page.getByRole('tablist', { name: 'Speak Booth practice modes' });
  await expect(tablist).toBeVisible();
  await expect(tablist).toMatchAriaSnapshot(`
    - tablist "Speak Booth practice modes":
      - tab "Solo 30 s" [selected]
      - tab "Debate Duo"
      - tab "Mock Interview"
  `);
  await tablist.getByRole('tab', { name: 'Debate Duo' }).click();
  await expect(page.getByRole('tabpanel')).toBeVisible();
  await tablist.getByRole('tab', { name: 'Mock Interview' }).click();
  await expect(page.getByRole('tabpanel')).toBeVisible();
});

test('clean URLs return 200 with zero console errors', async ({ page }) => {
  const cleanPaths = [
    '/case-study',
    '/partners',
    '/ops',
    '/verify',
    '/programmes/core',
    '/programmes/blueprint',
  ];
  for (const path of cleanPaths) {
    const errors: string[] = [];
    const onError = (err: Error): void => {
      errors.push(err.message);
    };
    const onConsole = (msg: { type: () => string; text: () => string }): void => {
      if (msg.type() === 'error') errors.push(msg.text());
    };
    page.on('pageerror', onError);
    page.on('console', onConsole);
    const res = await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(res?.status(), `status for ${path}`).toBe(200);
    expect(errors, `console errors on ${path}`).toEqual([]);
    page.off('pageerror', onError);
    page.off('console', onConsole);
  }
});

test('Hindi mode at 360x740 has no button/pill overflow, no Anton, and heading line-height >= 1.35', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await page.locator('.site-header').getByRole('button', { name: /हिन्दी/i }).click();

  const audit = await page.evaluate(() => {
    const overflows: string[] = [];
    document.querySelectorAll('button, a.btn, a.btn-poster, .lens-pill, .pe-pill').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (el.scrollWidth > el.clientWidth + 1) {
        overflows.push(
          `${el.tagName}.${el.className}:${String(el.scrollWidth)}>${String(el.clientWidth)}`,
        );
      }
    });
    const badHeadings: string[] = [];
    document.querySelectorAll('h1, h2, h3, .poster-display').forEach((el) => {
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize);
      const lh = parseFloat(cs.lineHeight);
      const ff = cs.fontFamily.toLowerCase();
      if (
        ff.includes('anton') ||
        (!ff.includes('noto') && !ff.includes('montserrat') && !ff.includes('inter'))
      ) {
        badHeadings.push(`font:${el.tagName}.${el.className}=${cs.fontFamily}`);
      }
      if (fs > 0 && lh > 0 && lh / fs < 1.34) {
        badHeadings.push(`lh:${el.tagName}.${el.className}=${(lh / fs).toFixed(2)}`);
      }
    });
    return {
      lang: document.documentElement.lang,
      docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      overflows,
      badHeadings,
    };
  });

  expect(audit.lang).toBe('hi');
  expect(audit.docOverflow).toBeLessThanOrEqual(1);
  expect(audit.overflows).toEqual([]);
  expect(audit.badHeadings).toEqual([]);
});

test('/judge at 390px passes WCAG 2.2 AA, loads all 6 targets with 200 & 0 errors, and reaches 6 of 6', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/judge');
  await page.waitForSelector('h1');

  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations).toEqual([]);

  for (let step = 1; step <= 6; step += 1) {
    const errors: string[] = [];
    const onError = (err: Error): void => {
      errors.push(err.message);
    };
    const onConsole = (msg: { type: () => string; text: () => string }): void => {
      if (msg.type() === 'error') errors.push(msg.text());
    };
    page.on('pageerror', onError);
    page.on('console', onConsole);

    const link = page.locator(`[data-step-link="${String(step)}"]`);
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    const resPromise = page.waitForResponse(
      (r) => r.request().isNavigationRequest() && r.status() < 400,
    );
    await link.click();
    const res = await resPromise;
    await page.waitForLoadState('domcontentloaded');
    expect(res.status(), `step ${String(step)} status (${href ?? ''})`).toBe(200);
    expect(errors, `step ${String(step)} console errors`).toEqual([]);

    page.off('pageerror', onError);
    page.off('console', onConsole);

    await page.goto('/judge', { waitUntil: 'domcontentloaded' });
  }

  await expect(page.locator('#jg-progress-text')).toHaveText('6 of 6 checked');
});

test('phone hero at 375x812 fits h1, both CTAs, and trust line above the fold', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.waitForSelector('#stage-heading');

  const boxes = await page.evaluate(() => {
    const bottomOf = (sel: string): number => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().bottom) : 9999;
    };
    return {
      h1: bottomOf('#stage-heading'),
      cta1: bottomOf('.hero-primary-cta'),
      cta2: bottomOf('.hero-secondary-cta'),
      trust: bottomOf('.hero-trust'),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });

  expect(boxes.overflow).toBeLessThanOrEqual(1);
  expect(boxes.h1).toBeLessThanOrEqual(812);
  expect(boxes.cta1).toBeLessThanOrEqual(812);
  expect(boxes.cta2).toBeLessThanOrEqual(812);
  expect(boxes.trust).toBeLessThanOrEqual(812);
});
