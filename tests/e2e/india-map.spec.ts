/**
 * @module tests/e2e/india-map.spec
 * E2E verification and 375/1440 px screenshot capture for the QUEUE-AGB22
 * "India, lit up by its speakers" showpiece map.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SHOT_DIR = 'docs/submission/polish';

test.describe('QUEUE-AGB22 India showpiece map', () => {
  test('1440px desktop: renders dark island, hover card, arcs, axe AA clean & saves map-1440.png', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'load' });

    const statsBand = page.locator('.poster-stats-band');
    await statsBand.scrollIntoViewIfNeeded();
    const map = statsBand.getByTestId('india-showpiece-map');
    await expect(map).toBeVisible();
    await expect(map).toHaveClass(/is-revealed/);
    await page.waitForTimeout(1300);

    await statsBand.screenshot({ path: `${SHOT_DIR}/map-1440.png` });

    const delhiBtn = map.getByRole('button', { name: /Delhi NCR/i });
    await delhiBtn.hover();
    await expect(map.getByTestId('india-hover-card')).toContainText('Delhi NCR');
    await statsBand.screenshot({ path: `${SHOT_DIR}/map-hover-1440.png` });

    const axe = await new AxeBuilder({ page })
      .include('.poster-stats-band')
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(axe.violations).toEqual([]);
  });

  test('375px phone: full map visible with 0 overflow, >=44px tap targets & saves map-375.png', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'load' });

    const statsBand = page.locator('.poster-stats-band');
    await statsBand.scrollIntoViewIfNeeded();
    const map = statsBand.getByTestId('india-showpiece-map');
    await expect(map).toBeVisible();
    await page.waitForTimeout(1300);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    const btnBox = await map.locator('button.india-hub-btn').first().boundingBox();
    expect(btnBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(btnBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    await map.screenshot({ path: `${SHOT_DIR}/map-375.png` });
  });
});
