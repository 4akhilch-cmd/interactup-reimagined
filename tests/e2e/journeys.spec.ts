import { expect, test } from '@playwright/test';

test('College door reorders page and reveals the campus chapter section', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: /College/i }).click();
  await expect(page).toHaveURL(/\?for=college/);
  const collegesSection = page.locator('#colleges');
  await expect(collegesSection).toBeVisible();
  await expect(collegesSection.getByRole('heading', { name: /Campus Chapter/i })).toBeVisible();
});

test('Speak Booth typed fallback scores a response and highlights fillers', async ({ page }) => {
  await page.goto('/');
  const booth = page.locator('#booth');
  await booth.scrollIntoViewIfNeeded();

  await booth.getByRole('button', { name: 'Type instead' }).click();
  await booth
    .getByLabel(/Type what you would say/i)
    .fill('Um, like, campus communities help students speak clearly and lead bold projects.');
  await booth.getByRole('button', { name: 'Score my response' }).click();

  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible();
  await expect(booth.getByRole('progressbar', { name: 'Fluency' })).toBeVisible();
  await expect(booth.getByRole('link', { name: 'Get coached free' })).toBeVisible();
});

test('Find Your Circle quiz recommends 3 programmes with apply and community links', async ({
  page,
}) => {
  await page.goto('/#quiz');
  const circle = page.locator('#circle');
  await circle.scrollIntoViewIfNeeded();

  await circle.getByRole('button', { name: /Launch a startup/i }).click();
  await circle.getByRole('button', { name: /Hands-on execution/i }).click();
  await circle.getByRole('button', { name: /6\+ hours/i }).click();

  await expect(circle.getByText('Your top 3 InteractUp circles')).toBeVisible();
  await expect(circle.locator('article')).toHaveCount(3);
  await expect(circle.getByRole('link', { name: 'Join the community' })).toBeVisible();
});

test('Project Brief Builder validates input and generates an encoded wa.me link', async ({
  page,
}) => {
  await page.goto('/?for=company#brief');
  const companies = page.locator('#companies, #partners').first();
  await companies.locator('#brief').scrollIntoViewIfNeeded();
  await expect(companies.getByLabel('Company or brand name')).toBeVisible({ timeout: 10_000 });

  await companies.getByLabel('Company or brand name').fill('Apex Retail India');
  await companies.getByLabel('Project type').selectOption('mystery');
  await companies.getByLabel('Number of locations').fill('15');
  await companies.getByLabel('Target timeline').selectOption('This month');
  await companies.getByLabel('Your name').fill('Kabir Mehta');
  await companies.getByRole('button', { name: 'Mumbai' }).click();
  await companies.getByRole('button', { name: 'Generate WhatsApp brief' }).click();

  const waLink = companies.getByRole('link', { name: 'Send brief on WhatsApp' });
  await expect(waLink).toBeVisible();
  const href = await waLink.getAttribute('href');
  expect(href).toMatch(/^https:\/\/wa\.me\/918383848516\?text=/);
  expect(decodeURIComponent(href ?? '')).toContain('Apex Retail India');
});

test('Programme Explorer has zero horizontal overflow and <=16:9 images at 360 and 412 px', async ({
  page,
}) => {
  for (const vp of [
    { width: 360, height: 740 },
    { width: 412, height: 915 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto('/');
    const explorer = page.locator('#programmes');
    await explorer.scrollIntoViewIfNeeded();
    await expect(explorer.locator('.pe-card').first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `overflow at ${String(vp.width)}px`).toBeLessThanOrEqual(1);

    const badImages = await explorer.locator('img').evaluateAll((imgs) =>
      imgs
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { w: r.width, h: r.height };
        })
        .filter((b) => b.w > 0 && b.h > b.w * 0.6),
    );
    expect(badImages, `tall images at ${String(vp.width)}px`).toEqual([]);
  }
});

test('Speak Booth voice flow with mocked webkitSpeechRecognition and mic-denied fallback', async ({
  page,
}) => {
  await page.addInitScript(() => {
    class FakeRecognition {
      lang = '';
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start(): void {
        const mode = (window as unknown as { __speechMode?: string }).__speechMode ?? 'ok';
        if (mode === 'denied') {
          window.setTimeout(() => {
            this.onerror?.({ error: 'not-allowed' });
          }, 50);
          return;
        }
        window.setTimeout(() => {
          this.onresult?.({ results: [{ 0: { transcript: 'Public speaking' }, isFinal: false }] });
        }, 60);
        window.setTimeout(() => {
          this.onresult?.({
            results: [{ 0: { transcript: 'Public speaking builds real' }, isFinal: false }],
          });
        }, 140);
        window.setTimeout(() => {
          this.onresult?.({
            results: [
              {
                0: { transcript: 'Public speaking builds real confidence on campus stages.' },
                isFinal: true,
              },
            ],
          });
        }, 220);
      }
      stop(): void {
        /* noop */
      }
      abort(): void {
        /* noop */
      }
    }
    Object.defineProperty(window, 'SpeechRecognition', {
      configurable: true,
      value: FakeRecognition,
    });
    Object.defineProperty(window, 'webkitSpeechRecognition', {
      configurable: true,
      value: FakeRecognition,
    });
  });

  await page.goto('/');
  const booth = page.locator('#booth');
  await booth.scrollIntoViewIfNeeded();
  await booth.getByRole('button', { name: 'Start 30s mic challenge' }).click();
  await expect(booth.getByRole('timer')).toBeVisible({ timeout: 6000 });
  await expect(
    booth.getByText('Public speaking builds real confidence on campus stages.'),
  ).toBeVisible();
  await booth.getByRole('button', { name: 'Finish & score now' }).click();
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible();

  // Mic-denied path falls back to typed mode and still reaches a result card
  await page.evaluate(() => {
    (window as unknown as { __speechMode?: string }).__speechMode = 'denied';
  });
  await booth.getByRole('button', { name: 'Try another topic' }).click();
  await booth.getByRole('button', { name: 'Start 30s mic challenge' }).click();
  await expect(booth.getByLabel(/Type what you would say/i)).toBeVisible({ timeout: 6000 });
  await booth
    .getByLabel(/Type what you would say/i)
    .fill('Even without a mic, clear structure wins the room.');
  await booth.getByRole('button', { name: 'Score my response' }).click();
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible();
});

test('Speak Booth displays AI coach when /api/coach succeeds and Quick feedback when it fails', async ({
  page,
}) => {
  await page.route('**/api/coach', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        source: 'ai',
        strengths: ['Strong opening stance', 'Natural conversational energy'],
        fixes: ['Add one campus example', 'Pause before your closing line'],
        nextDrill: 'Repeat your opening in 10 seconds with zero fillers.',
        rewrite: 'Every confident speaker begins before they feel ready.',
      }),
    });
  });

  await page.goto('/');
  const booth = page.locator('#booth');
  await booth.scrollIntoViewIfNeeded();
  await booth.getByRole('button', { name: 'Type instead' }).click();
  await booth
    .getByLabel(/Type what you would say/i)
    .fill('Starting early builds confidence on campus stages.');
  await booth.getByRole('button', { name: 'Score my response' }).click();
  await expect(booth.getByText('AI coach')).toBeVisible();
  await expect(booth.getByText(/Every confident speaker begins/i)).toBeVisible();

  await page.unroute('**/api/coach');
  await page.route('**/api/coach', async (route) => {
    await route.fulfill({ status: 500, body: JSON.stringify({ ok: false, error: 'down' }) });
  });
  await booth.getByRole('button', { name: 'Try another topic' }).click();
  await booth.getByRole('button', { name: 'Type instead' }).click();
  await booth
    .getByLabel(/Type what you would say/i)
    .fill('Clear structure beats memorised scripts every time.');
  await booth.getByRole('button', { name: 'Score my response' }).click();
  await expect(booth.getByText('Quick feedback')).toBeVisible();
});

test('Speak Booth Hindi language picker emits Hindi recognition result and renders share card', async ({
  page,
}) => {
  await page.addInitScript(() => {
    class HindiMockRecognition {
      lang = '';
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start(): void {
        (window as unknown as { __lastRecLang?: string }).__lastRecLang = this.lang;
        window.setTimeout(() => {
          this.onresult?.({
            results: [
              {
                0: {
                  transcript: 'आज मंच पर बोलना हर छात्र के लिए आत्मविश्वास बढ़ाता है।',
                },
                isFinal: true,
              },
            ],
          });
        }, 120);
      }
      stop(): void {
        /* noop */
      }
      abort(): void {
        /* noop */
      }
    }
    Object.defineProperty(window, 'SpeechRecognition', {
      configurable: true,
      value: HindiMockRecognition,
    });
    Object.defineProperty(window, 'webkitSpeechRecognition', {
      configurable: true,
      value: HindiMockRecognition,
    });
  });

  await page.goto('/');
  const booth = page.locator('#booth');
  await booth.scrollIntoViewIfNeeded();

  const hindiRadio = booth.getByRole('radio', { name: /Hindi/i });
  await hindiRadio.click();
  await expect(hindiRadio).toHaveAttribute('aria-checked', 'true');
  await expect(booth.getByText(/Answer in हिन्दी/)).toBeVisible();

  await booth.getByRole('button', { name: 'Start 30s mic challenge' }).click();
  await expect(booth.getByRole('timer')).toBeVisible({ timeout: 6000 });
  await expect(booth.getByText('आज मंच पर बोलना हर छात्र के लिए आत्मविश्वास बढ़ाता है।')).toBeVisible();
  const usedLang = await page.evaluate(
    () => (window as unknown as { __lastRecLang?: string }).__lastRecLang,
  );
  expect(usedLang).toBe('hi-IN');

  await booth.getByRole('button', { name: 'Finish & score now' }).click();
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible();
  await expect(booth.getByText('Total words')).toBeVisible();
  await expect(booth.getByText('Words / min')).toBeVisible();
  await expect(booth.getByRole('button', { name: 'Share my card' })).toBeVisible();
});

test('PWA service worker registers and serves the app shell offline', async ({ page, context }) => {
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(async () => {
    if ('serviceWorker' in navigator) {
      await navigator.serviceWorker.ready;
    }
  });
  await page.reload({ waitUntil: 'load' });

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#stage-heading')).toBeVisible({ timeout: 10_000 });
  await context.setOffline(false);
});

test('Phone app bar at 390x844 has 44px+ tabs, hides on scroll down, opens Find, and respects Hindi & tour', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const bar = page.getByRole('navigation', { name: 'Quick navigation' });
  await expect(bar).toBeVisible();

  const tabs = bar.locator('a, button');
  await expect(tabs).toHaveCount(5);
  for (let i = 0; i < 5; i += 1) {
    const box = await tabs.nth(i).boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
  }

  // Find tab opens ⌘K palette
  await bar.getByRole('button', { name: 'Find' }).click();
  await expect(page.getByRole('dialog', { name: /Find anything/i })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /Find anything/i })).toBeHidden();

  // Scroll down hides bar; scroll up reveals bar
  await page.evaluate(() => {
    window.scrollTo(0, 600);
  });
  await expect(bar).toHaveAttribute('data-hidden', 'true');
  await page.evaluate(() => {
    window.scrollTo(0, 400);
  });
  await expect(bar).toHaveAttribute('data-hidden', 'false');

  // Hindi toggle updates labels
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page
    .locator('.site-header')
    .getByRole('button', { name: /हिन्दी \(Hindi\)/i })
    .click();
  const hiBar = page.getByRole('navigation', { name: 'त्वरित नेविगेशन' });
  await expect(hiBar).toBeVisible();
  await expect(hiBar.getByRole('link', { name: 'होम' })).toBeVisible();
  await expect(hiBar.getByRole('button', { name: 'खोजें' })).toBeVisible();
});

test('Speak Booth runs the 25-second mic-free sample end to end with mic APIs removed', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: undefined });
    Object.defineProperty(window, 'webkitSpeechRecognition', {
      configurable: true,
      value: undefined,
    });
  });

  await page.goto('/');
  const booth = page.locator('#booth');
  await booth.scrollIntoViewIfNeeded();

  const sampleBtn = booth.getByRole('button', { name: 'No mic? Try a 25-second sample' });
  await expect(sampleBtn).toBeVisible({ timeout: 12_000 });
  await sampleBtn.click();

  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(booth.getByText(/Sample speech · Not a real member/i)).toBeVisible();
  await expect(booth.getByRole('button', { name: 'Share my card' })).toBeVisible();
});

test('Founder Handoff Kit (/handoff/) returns 200, passes axe WCAG 2.2 AA, and has well-formed external links', async ({
  page,
}) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const res = await page.goto('/handoff.html', { waitUntil: 'load' });
  expect(res?.status()).toBe(200);
  await expect(
    page.getByRole('heading', { level: 1, name: /Own and run this site tomorrow/i }),
  ).toBeVisible();

  const extHrefs = await page
    .locator('a[href^="http"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href') ?? ''));
  expect(extHrefs.length).toBeGreaterThanOrEqual(3);
  for (const href of extHrefs) {
    const parsed = new URL(href);
    expect(parsed.protocol).toBe('https:');
    expect(parsed.hostname.length).toBeGreaterThan(3);
  }

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(axe.violations).toEqual([]);
});

test('Service worker activates cleanly with zero console errors across /, /judge, /ops, /handoff, /case-study', async ({
  browser,
  baseURL,
}) => {
  const origin = baseURL ?? 'http://127.0.0.1:4173';
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    errors.push(err.message);
  });

  await page.goto(`${origin}/`, { waitUntil: 'load' });
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg.active);
  });
  expect(swReady).toBe(true);

  for (const route of ['/judge', '/ops', '/handoff', '/case-study']) {
    const res = await page.goto(`${origin}${route}`, { waitUntil: 'load' });
    expect(res?.status()).toBe(200);
  }

  expect(errors).toEqual([]);
  await context.close();
});
