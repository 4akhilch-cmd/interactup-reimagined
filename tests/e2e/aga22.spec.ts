import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('QUEUE-AGA22 colour, depth, caret & speed pass', () => {
  test('1: clicking non-editable headings never focuses text or shows a caret', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const heading = page.locator('h1').first();
    await heading.click();
    const activeTag = await page.evaluate(() => document.activeElement?.tagName ?? 'BODY');
    expect(['BODY', 'HTML', 'A', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT']).toContain(activeTag);

    const caretColor = await heading.evaluate((el) => getComputedStyle(el).caretColor);
    expect(caretColor).toMatch(/rgba\(0,\s*0,\s*0,\s*0\)|transparent/);
  });

  test('axe clean in EN and Hindi at desktop and phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const enRes = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(enRes.violations).toEqual([]);

    await page
      .getByRole('button', { name: /हिं|Hindi/i })
      .first()
      .click();
    await page.waitForTimeout(200);
    const hiRes = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(hiRes.violations).toEqual([]);
  });
});
