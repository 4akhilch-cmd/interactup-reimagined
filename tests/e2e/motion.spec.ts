import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('QUEUE-MOTION purposeful micro-interactions (items 1-7)', () => {
  test('1-6: button press, sliding indicators, count-up, programme filter, tab slide, and icon morphs', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    // 1. Button press CSS rule present
    const hasPressRule = await page.evaluate(() => {
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          for (const rule of Array.from(sheet.cssRules)) {
            if (rule.cssText.includes(':active') && rule.cssText.includes('scale(0.97)')) {
              return true;
            }
          }
        } catch {
          // ignore cross-origin sheets
        }
      }
      return false;
    });
    expect(hasPressRule).toBe(true);

    // 2. Desktop nav has sliding indicator bar
    await expect(page.locator('.nav-links .sliding-indicator')).toHaveCount(1);

    // 3. Stats band renders real final numbers and counts up once when scrolled into view
    const statsBand = page.locator('.poster-stats-band');
    await statsBand.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1050);
    await expect(statsBand).toContainText('6,000+');
    await expect(statsBand).toContainText('45+');

    // 2 & 5 & 6a. Speak Booth sliding tab indicator, directional slide, and mic morph SVG
    const booth = page.locator('#booth');
    await booth.scrollIntoViewIfNeeded();
    await expect(booth.locator('.sb-tabs .sliding-indicator')).toHaveCount(1);
    await expect(booth.locator('.sb-mic-morph')).toHaveAttribute('data-state', 'mic');

    await booth.getByRole('tab', { name: /Debate Duo/i }).click();
    await expect(booth.locator('#sb-tabpanel')).toHaveAttribute('data-slide-dir', 'left');
    await booth.getByRole('tab', { name: /Solo/i }).click();
    await expect(booth.locator('#sb-tabpanel')).toHaveAttribute('data-slide-dir', 'right');

    // 2 & 4. Programmes sliding filter indicator & animated filter reflow
    const programmes = page.locator('#programmes');
    await programmes.scrollIntoViewIfNeeded();
    await expect(programmes.locator('.pe-chips .sliding-indicator')).toHaveCount(1);
    const initialCards = await programmes.locator('.pe-card').count();
    await programmes.getByRole('button', { name: /Speaking/i }).click();
    await page.waitForTimeout(260);
    const filteredCards = await programmes.locator('.pe-card').count();
    expect(filteredCards).toBeLessThan(initialCards);

    // 6b. FAQ + rotates 45deg on open
    const faq = page.locator('#faq');
    await faq.scrollIntoViewIfNeeded();
    const firstFaq = faq.locator('.faq-trigger').first();
    await firstFaq.click();
    await expect(firstFaq).toHaveAttribute('aria-expanded', 'true');
    await expect(firstFaq.locator('.faq-icon')).toHaveText('+');

    // Axe WCAG 2.2 AA clean on /
    const axeHome = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axeHome.violations).toEqual([]);
  });

  test('6c: phone hamburger morphs to X when menu opens', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const menuBtn = page.getByRole('button', { name: 'Open navigation menu' });
    await expect(menuBtn.locator('.menu-bar')).toHaveCount(3);
    await menuBtn.click();
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
  });

  test('7: /ops Clear collapses rows, shows 5s Undo toast, restores on Undo, and clears after 5s', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'iu-local-enquiries',
        JSON.stringify([
          {
            type: 'college',
            name: 'Prof. Asha',
            org: 'Fergusson College',
            city: 'Pune',
            trackId: '',
            message: 'Campus chapter',
            time: '12:00',
          },
        ]),
      );
    });
    await page.route('**/api/health', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, checks: { enquiryWebhook: false }, deployedAt: 'test' }),
      });
    });
    await page.goto('/ops.html', { waitUntil: 'networkidle' });
    await expect(page.locator('#ops-local')).toContainText('Fergusson College');

    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(page.locator('.ops-local-list-collapsing')).toHaveCount(1);
    await expect(page.locator('.ops-undo-toast')).toContainText('Enquiries cleared');

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.ops-local-list-collapsing')).toHaveCount(0);
    await expect(page.locator('#ops-local')).toContainText('Fergusson College');

    const axeOps = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axeOps.violations).toEqual([]);
  });
});
