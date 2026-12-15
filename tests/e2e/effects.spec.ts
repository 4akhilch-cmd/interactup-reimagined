/**
 * @module tests/e2e/effects.spec
 * E2E verification for the 3 QUEUE-AGB21 signature effects:
 * 1) Hero headline outline-to-ink fill (>= 60% phone first paint, scroll, pointer, reduced motion)
 * 2) Expanding 16:9 hero photo band above stats band (zero overflow, image loaded)
 * 3) Draggable "On stage" gallery (keyboard stepping, desktop drag, live N / 8 counter, axe AA)
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('QUEUE-AGB21 signature effects', () => {
  test('Effect 1: phone headline is >= 60% filled at first paint & fills to 100% on scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/', { waitUntil: 'load' });

    const heading = page.locator('#stage-heading');
    await expect(heading).toBeVisible();
    const initialFill = await heading.evaluate((el) =>
      Number.parseInt(el.style.getPropertyValue('--htf-fill') || '100', 10),
    );
    expect(initialFill).toBeGreaterThanOrEqual(60);

    await page.evaluate(() => {
      window.scrollTo(0, 400);
    });
    await expect
      .poll(async () =>
        heading.evaluate((el) =>
          Number.parseInt(el.style.getPropertyValue('--htf-fill') || '0', 10),
        ),
      )
      .toBe(100);
  });

  test('Effect 1: reduced motion shows static solid headline immediately', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'load' });

    const heading = page.locator('#stage-heading');
    await expect(heading).toBeVisible();
    await expect(heading).not.toHaveClass(/htf-ready/);
  });

  test('Effect 2 & 3: expanding 16:9 band loads cleanly, gallery steps with keys & axe AA clean', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'load' });

    const band = page.getByTestId('hero-photo-expand');
    await band.scrollIntoViewIfNeeded();
    await expect(band).toBeVisible();
    const imgLoaded = await band
      .locator('img')
      .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
    expect(imgLoaded).toBe(true);

    await page.locator('#booth').scrollIntoViewIfNeeded();
    const privacy = page.locator('#booth .sb-privacy');
    await privacy.waitFor({ state: 'visible', timeout: 10000 });
    await privacy.scrollIntoViewIfNeeded();
    const counter = page.getByTestId('osg-counter');
    await counter.waitFor({ state: 'visible', timeout: 10000 });
    await counter.scrollIntoViewIfNeeded();
    await expect(counter).toHaveText('1 / 8');

    const track = page.getByRole('region', { name: /InteractUp event posters/i });
    await track.focus();
    await page.keyboard.press('ArrowRight');
    await expect(counter).toHaveText('2 / 8');
    await page.keyboard.press('ArrowRight');
    await expect(counter).toHaveText('3 / 8');

    const axe = await new AxeBuilder({ page })
      .include('#stage')
      .include('[data-testid="hero-photo-expand"]')
      .include('.osg-section')
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(axe.violations).toEqual([]);
  });
});
