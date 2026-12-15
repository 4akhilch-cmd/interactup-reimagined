import { expect, test, type ConsoleMessage, type Page, type Request } from '@playwright/test';
import { STATS } from '../../src/content/impact';
import { LINKS } from '../../src/content/links';
import { COMPETITIONS, PROGRAMS } from '../../src/content/programs';

const LIVE_URL = process.env['REDTEAM_LIVE_URL'] ?? '';
const IS_LIVE = LIVE_URL.length > 0;
const SUBMIT_PROD = process.env['REDTEAM_SUBMIT_PROD'] === '1';
const CHECK_EXTERNAL = process.env['REDTEAM_CHECK_EXTERNAL'] === '1' || IS_LIVE;

if (IS_LIVE) {
  test.use({ baseURL: LIVE_URL });
}

interface Telemetry {
  readonly consoleErrors: string[];
  readonly consoleWarnings: string[];
  readonly pageErrors: string[];
  readonly failedRequests: string[];
  readonly badResponses: string[];
}

function attachTelemetry(page: Page): Telemetry {
  const telemetry: Telemetry = {
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    failedRequests: [],
    badResponses: [],
  };

  page.on('console', (msg: ConsoleMessage) => {
    const type = msg.type();
    if (type === 'error') telemetry.consoleErrors.push(msg.text());
    else if (type === 'warning') telemetry.consoleWarnings.push(msg.text());
  });
  page.on('pageerror', (err: Error) => {
    telemetry.pageErrors.push(err.message);
  });
  page.on('requestfailed', (req: Request) => {
    const reason = req.failure()?.errorText ?? 'unknown';
    // Ignore aborted requests caused by navigation
    if (reason !== 'net::ERR_ABORTED') {
      telemetry.failedRequests.push(`${req.method()} ${req.url()} (${reason})`);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      telemetry.badResponses.push(`${String(res.status())} ${res.url()}`);
    }
  });

  return telemetry;
}

async function applyRedteamViewport(page: Page, projectName: string): Promise<void> {
  if (projectName.includes('mobile')) {
    await page.setViewportSize({ width: 412, height: 915 }); // Pixel 7
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
  }
}

async function assertNoOverflowAndNoBadText(page: Page, contextLabel: string): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, `horizontal overflow (${contextLabel})`).toBeLessThanOrEqual(1);

  const badTokens = await page.evaluate(() => {
    const text = document.body.innerText;
    const hits: string[] = [];
    if (/\bundefined\b/.test(text)) hits.push('undefined');
    if (/\bNaN\b/.test(text)) hits.push('NaN');
    if (/lorem ipsum/i.test(text)) hits.push('lorem ipsum');
    if (text.includes('Loading…')) hits.push('stuck Loading…');
    return hits;
  });
  expect(badTokens, `bad visible text (${contextLabel})`).toEqual([]);
}

test.describe('Red-team full journey & hygiene suite', () => {
  test('Hero map city tap, 4 audience lenses, numbers vs src/content, and keyboard navigation', async ({
    page,
  }, testInfo) => {
    await applyRedteamViewport(page, testInfo.project.name);
    const tel = attachTelemetry(page);

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('#stage-heading')).toBeVisible();
    await assertNoOverflowAndNoBadText(page, 'initial load');

    // Verify stats numbers match src/content/impact.ts (scroll stats band into view for mobile count-up)
    const statsBand = page.locator('.poster-stats-band').first();
    await statsBand.scrollIntoViewIfNeeded();
    await expect(statsBand).toContainText('6,000+', { timeout: 5000 });
    const bodyText = await page.locator('body').innerText();
    for (const stat of STATS) {
      const formatted = stat.value.toLocaleString('en-IN');
      const plain = String(stat.value);
      const hasNumber = bodyText.includes(formatted) || bodyText.includes(plain);
      expect(hasNumber, `Missing stat ${plain}${stat.suffix} (${stat.label})`).toBe(true);
    }

    // 1. Hero map: tap a city -> card opens -> close with Escape
    const cityBtn = page.locator('.poster-stats-band button.india-hub-btn').first();
    await cityBtn.click();
    const cityDialog = page.locator('.city-sheet-backdrop[role="dialog"]');
    await expect(cityDialog).toBeVisible();
    await expect(cityDialog).toContainText(/Delhi NCR|Mumbai|Bengaluru|Pune|Kolkata/i);
    await page.keyboard.press('Escape');
    await expect(cityDialog).toBeHidden();

    // 2. Audience lens: all 4 lenses
    await page.locator('#lens').scrollIntoViewIfNeeded();
    const audiences = [
      { label: /Student/i, param: 'student', section: '#booth' },
      { label: /College/i, param: 'college', section: '#colleges' },
      { label: /Company/i, param: 'company', section: '#partners' },
      { label: /Founder/i, param: 'founder', section: '#founders' },
    ];
    for (const aud of audiences) {
      const radio = page.locator('#lens').getByRole('radio', { name: aud.label });
      await radio.evaluate((el) => {
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
      });
      await radio.click();
      await expect(page).toHaveURL(new RegExp(`\\?for=${aud.param}`));
      await expect(page.locator(aud.section)).toBeVisible();
      await assertNoOverflowAndNoBadText(page, `lens=${aud.param}`);
    }

    // Reset lens via navbar pill
    const resetPill = page.locator('.audience-pill');
    if (await resetPill.isVisible()) {
      await resetPill.click();
    }

    // Keyboard-only focus check: Tab from top moves focus cleanly
    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName ?? '');
    expect(['A', 'BUTTON', 'INPUT']).toContain(activeTag);

    expect(tel.pageErrors, 'page errors').toEqual([]);
    expect(tel.consoleErrors, 'console errors').toEqual([]);
    expect(tel.failedRequests, 'failed requests').toEqual([]);
    expect(tel.badResponses, 'HTTP >= 400 responses').toEqual([]);
  });

  test('Speak Booth English + Hindi typed fallback, insights, ladder, share, certificate + /verify', async ({
    page,
    context,
  }, testInfo) => {
    await applyRedteamViewport(page, testInfo.project.name);
    const tel = attachTelemetry(page);

    if (!IS_LIVE) {
      await page.route('**/api/coach', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            source: 'rules',
            strengths: ['Clear opening', 'Steady pace'],
            fixes: ['Trim filler words', 'Add one concrete example'],
            nextDrill: 'Repeat your opening sentence cleanly.',
            rewrite: 'Campus stages build real confidence.',
          }),
        });
      });
    }

    await page.goto('/', { waitUntil: 'networkidle' });
    const booth = page.locator('#booth');
    await booth.scrollIntoViewIfNeeded();

    // English typed fallback
    await booth.getByRole('button', { name: /Type instead/i }).click();
    await booth
      .getByLabel(/Type what you would say/i)
      .fill(
        'Um, like, campus speaking communities help every student build confidence, lead projects, and communicate clearly.',
      );
    await booth.getByRole('button', { name: /Score my response/i }).click();

    await expect(booth.locator('.sb-score-of')).toHaveText('out of 100', { timeout: 10_000 });
    await expect(booth.getByRole('progressbar', { name: 'Fluency' })).toBeVisible();
    // Insights + Ladder + Share + Certificate
    await expect(booth.locator('.sb-insights, .sb-ladder, .sb-cert-box').first()).toBeVisible();
    await expect(booth.getByRole('button', { name: /Share my card/i })).toBeVisible();
    await expect(booth.getByRole('button', { name: /Share your score/i })).toBeVisible();

    // Practice Scorecard generation + /verify
    await booth.locator('#sb-cert-name').fill('Aarav Sharma');
    await booth.getByRole('button', { name: /Create Practice Scorecard/i }).click();
    const certLink = booth.getByRole('link', { name: /Open A4 Practice Scorecard/i });
    await expect(certLink).toBeVisible({ timeout: 10_000 });
    const verifyHref = await certLink.getAttribute('href');
    expect(verifyHref).toContain('/verify');

    if (IS_LIVE && verifyHref) {
      const verifyPage = await context.newPage();
      const verifyTel = attachTelemetry(verifyPage);
      const res = await verifyPage.goto(verifyHref, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(verifyPage.locator('body')).toContainText('Aarav Sharma');
      expect(verifyTel.pageErrors).toEqual([]);
      expect(verifyTel.consoleErrors).toEqual([]);
      await verifyPage.close();
    }

    // Switch to Hindi in Speak Booth + typed fallback
    await booth.getByRole('button', { name: /Try another topic/i }).click();
    const hindiRadio = booth.getByRole('radio', { name: /Hindi|हिन्दी/i });
    await hindiRadio.click();
    await expect(hindiRadio).toHaveAttribute('aria-checked', 'true');
    await booth.getByRole('button', { name: /Type instead/i }).click();
    await booth
      .getByLabel(/Type what you would say/i)
      .fill('आज मंच पर बोलना हर छात्र के लिए आत्मविश्वास और नेतृत्व क्षमता बढ़ाता है।');
    await booth.getByRole('button', { name: /Score my response/i }).click();
    await expect(booth.locator('.sb-score-of')).toHaveText('out of 100', { timeout: 10_000 });

    await assertNoOverflowAndNoBadText(page, 'speak-booth');
    expect(tel.pageErrors, 'page errors').toEqual([]);
    expect(tel.consoleErrors, 'console errors').toEqual([]);
    expect(tel.failedRequests, 'failed requests').toEqual([]);
    expect(tel.badResponses, 'HTTP >= 400 responses').toEqual([]);
  });

  test('Programmes filter, Circle quiz, Competitions links, Partners brief builder, Campus enquiry', async ({
    page,
  }, testInfo) => {
    await applyRedteamViewport(page, testInfo.project.name);
    const tel = attachTelemetry(page);

    const allowRealProdSubmit = IS_LIVE && SUBMIT_PROD && !testInfo.project.name.includes('mobile');
    if (!allowRealProdSubmit) {
      await page.route('**/api/enquiry', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            delivered: false,
            whatsapp: 'https://wa.me/918383848516?text=Mocked%20Redteam%20Enquiry',
          }),
        });
      });
    }

    await page.goto('/', { waitUntil: 'networkidle' });

    // Programmes filter
    const explorer = page.locator('#programmes');
    await explorer.scrollIntoViewIfNeeded();
    await expect(explorer.locator('.pe-card')).toHaveCount(PROGRAMS.length, { timeout: 10_000 });
    await explorer
      .getByRole('button', { name: /Startups/i })
      .first()
      .click();
    await expect
      .poll(async () => explorer.locator('.pe-card').count())
      .toBeLessThan(PROGRAMS.length);
    const filteredCount = await explorer.locator('.pe-card').count();
    expect(filteredCount).toBeGreaterThan(0);
    await explorer.getByRole('button', { name: /^All/i }).first().click();

    // Circle quiz (expand disclosure drawer first)
    const circle = page.locator('#circle');
    await circle.scrollIntoViewIfNeeded();
    const quizToggle = circle.getByRole('button', { name: /Open the quiz/i });
    if (await quizToggle.isVisible()) await quizToggle.click();
    await circle.getByRole('button', { name: /Launch a startup/i }).click();
    await circle.getByRole('button', { name: /Hands-on execution/i }).click();
    await circle.getByRole('button', { name: /6\+ hours/i }).click();
    await expect(circle.locator('article')).toHaveCount(3);

    // Competitions links match src/content/programs.ts
    const comps = page.locator('#competitions');
    await comps.scrollIntoViewIfNeeded();
    for (const comp of COMPETITIONS) {
      await expect(comps.locator(`a[href="${comp.href}"]`)).toBeVisible();
    }

    // Partners brief builder (expand disclosure drawer via "Scope a project")
    const partners = page.locator('#partners');
    await partners.scrollIntoViewIfNeeded();
    await partners.getByRole('button', { name: /Scope a project/i }).click();
    await expect(partners.getByLabel('Company or brand name')).toBeVisible({ timeout: 10_000 });
    await partners.getByLabel('Company or brand name').fill('RedTeam Retail');
    await partners.getByLabel('Project type').selectOption('mystery');
    await partners.getByLabel('Number of locations').fill('10');
    await partners.getByLabel('Target timeline').selectOption('This month');
    await partners.getByLabel('Your name').fill('QA Judge');
    await partners.getByRole('button', { name: 'Mumbai' }).click();
    await partners.getByRole('button', { name: 'Generate WhatsApp brief' }).click();
    await expect(partners.getByRole('link', { name: 'Send brief on WhatsApp' })).toBeVisible();

    // Campus enquiry form (expand disclosure drawer first, honeypot-free happy path)
    const colleges = page.locator('#colleges');
    await colleges.scrollIntoViewIfNeeded();
    const kitToggle = colleges.getByRole('button', { name: /Open chapter kit & enquiry/i });
    if (await kitToggle.isVisible()) await kitToggle.click();
    await expect(colleges.locator('#ce-name')).toBeVisible({ timeout: 10_000 });
    await colleges.locator('#ce-name').fill('Dr. QA Reviewer');
    await colleges.locator('#ce-email').fill('qa.reviewer@example.edu.in');
    await colleges.locator('#ce-org').fill('National Institute of QA');
    await colleges.locator('#ce-city').fill('Pune');
    await colleges.locator('#ce-msg').fill('Automated pre-submission QA smoke test (single run).');
    await colleges.getByRole('button', { name: /Request a campus chapter/i }).click();
    await expect(colleges.locator('.ce-status')).toBeVisible({ timeout: 10_000 });
    await expect(colleges.getByRole('link', { name: /Send on WhatsApp/i })).toBeVisible();

    await assertNoOverflowAndNoBadText(page, 'core-widgets');
    expect(tel.pageErrors, 'page errors').toEqual([]);
    expect(tel.consoleErrors, 'console errors').toEqual([]);
    expect(tel.failedRequests, 'failed requests').toEqual([]);
    expect(tel.badResponses, 'HTTP >= 400 responses').toEqual([]);
  });

  test('Cmd+K search, FAQ, Guided tour, Hindi UI toggle, Comfort panel all modes, Lite mode', async ({
    page,
  }, testInfo) => {
    await applyRedteamViewport(page, testInfo.project.name);
    const tel = attachTelemetry(page);

    await page.goto('/', { waitUntil: 'networkidle' });

    // Cmd/Ctrl+K search palette
    await page.keyboard.press('Control+k');
    const searchInput = page.getByRole('combobox').or(page.locator('.find-input')).first();
    await expect(searchInput).toBeVisible({ timeout: 5000 });
    await searchInput.fill('Fluency');
    await expect(page.locator('.find-dialog')).toContainText(/Fluency/i);
    await page.keyboard.press('Escape');
    await expect(searchInput).toBeHidden();

    // Guided tour
    await page.getByRole('button', { name: /Take the 60-s tour/i }).click();
    const tourDialog = page.locator('[role="dialog"]').last();
    await expect(tourDialog).toBeVisible();
    const nextBtn = tourDialog.getByRole('button', { name: /Next/i });
    if (await nextBtn.isVisible()) {
      await nextBtn.click();
    }
    await page.keyboard.press('Escape');

    // FAQ expand/collapse
    const faq = page.locator('#faq');
    await faq.scrollIntoViewIfNeeded();
    const firstFaq = faq.locator('summary, button[aria-expanded]').first();
    await firstFaq.click();

    // Hindi UI toggle
    const langBtn = page.locator('header .lang-toggle button[lang="hi"]').first();
    await langBtn.click();
    await expect(page.locator('#stage-heading')).toContainText('शुरू करो');
    await expect(page.locator('#lens')).toContainText('आप कौन हैं?');
    await expect(page.locator('#faq')).toContainText('अक्सर पूछे जाने वाले सवाल');
    await expect(page.locator('#join')).toContainText('WhatsApp पर फ्री जुड़ें');
    await assertNoOverflowAndNoBadText(page, 'hindi-mode');
    // Toggle back to English
    await page.locator('header .lang-toggle button', { hasText: 'EN' }).first().click();
    await expect(page.locator('#stage-heading')).toContainText('Start to be');

    // Comfort panel all modes (trigger in footer on desktop, or mobile drawer / footer on mobile)
    const footerAa = page
      .locator('footer')
      .getByRole('button', { name: /Accessibility and reading comfort/i });
    await footerAa.scrollIntoViewIfNeeded();
    await footerAa.click();
    const comfortDialog = page.getByRole('dialog', { name: /Reading & comfort/i });
    await expect(comfortDialog).toBeVisible();

    for (const sz of ['115%', '130%', '100%']) {
      await comfortDialog.getByRole('button', { name: sz }).click();
      const attr = await page.evaluate(() => document.documentElement.dataset['textSize']);
      expect(attr).toBe(sz.replace('%', ''));
    }
    for (const sw of ['High contrast', 'Reduce motion', 'Readable spacing']) {
      await comfortDialog.getByRole('switch', { name: sw }).click();
    }
    const attrs = await page.evaluate(() => ({
      contrast: document.documentElement.dataset['contrast'],
      motion: document.documentElement.dataset['motion'],
      spacing: document.documentElement.dataset['spacing'],
    }));
    expect(attrs).toEqual({ contrast: 'high', motion: 'reduce', spacing: 'readable' });
    await assertNoOverflowAndNoBadText(page, 'comfort-all-on');
    await comfortDialog.getByRole('button', { name: 'Reset defaults' }).click();
    await page.keyboard.press('Escape');

    // Lite mode toggle
    const liteToggle = page.getByRole('button', { name: /Lite mode/i });
    await liteToggle.scrollIntoViewIfNeeded();
    await liteToggle.click();
    await expect(page.getByText(/Lite mode is on/i)).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset['lite']))
      .toBe('true');
    await liteToggle.click();

    expect(tel.pageErrors, 'page errors').toEqual([]);
    expect(tel.consoleErrors, 'console errors').toEqual([]);
    expect(tel.failedRequests, 'failed requests').toEqual([]);
    expect(tel.badResponses, 'HTTP >= 400 responses').toEqual([]);
  });

  test('Static pages (/case-study.html, /ops.html, /partners.html), 404, and offline SW', async ({
    page,
    context,
  }, testInfo) => {
    await applyRedteamViewport(page, testInfo.project.name);

    for (const path of ['/case-study.html', '/ops.html', '/partners.html']) {
      const tel = attachTelemetry(page);
      const res = await page.goto(path, { waitUntil: 'networkidle' });
      expect(res?.status(), `${path} status`).toBe(200);
      await assertNoOverflowAndNoBadText(page, path);
      expect(tel.pageErrors, `${path} page errors`).toEqual([]);
      expect(tel.consoleErrors, `${path} console errors`).toEqual([]);
      expect(tel.failedRequests, `${path} failed requests`).toEqual([]);
      expect(tel.badResponses, `${path} HTTP >= 400`).toEqual([]);
    }

    // /ops.html renders integration status rows without getting stuck on Loading
    await page.goto('/ops.html', { waitUntil: 'load' });
    await expect(page.locator('#ops-list .ops-badge').first()).toContainText(
      /Connected|Not connected/,
      {
        timeout: 10_000,
      },
    );
    await expect(page.locator('body')).not.toContainText('Checking…');

    // 404 page
    const res404 = await page.goto('/non-existent-redteam-check-404', {
      waitUntil: 'domcontentloaded',
    });
    if (IS_LIVE) {
      expect(res404?.status()).toBe(404);
      await expect(page.locator('body')).toContainText(/404|not found|home/i);
    }

    // Offline service worker
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await page.reload({ waitUntil: 'networkidle' });
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#stage-heading')).toBeVisible({ timeout: 10_000 });
    await context.setOffline(false);
  });

  test('External links reachability audit', async ({ request }, testInfo) => {
    test.skip(
      !CHECK_EXTERNAL || testInfo.project.name.includes('mobile'),
      'Run external link check once',
    );

    const urls = Array.from(new Set([...Object.values(LINKS), ...COMPETITIONS.map((c) => c.href)]));

    const results: { url: string; status: number | string }[] = [];
    for (const url of urls) {
      try {
        const res = await request.get(url, {
          timeout: 15_000,
          headers: {
            'user-agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          },
        });
        results.push({ url, status: res.status() });
      } catch (err) {
        results.push({ url, status: err instanceof Error ? err.message : String(err) });
      }
    }

    // Log full audit table for diagnostics, fail on hard 404 / 410 / 5xx / network errors
    const broken = results.filter(
      (r) =>
        typeof r.status !== 'number' || r.status === 404 || r.status === 410 || r.status >= 500,
    );
    expect(broken, `Broken external links: ${JSON.stringify(results, null, 2)}`).toEqual([]);
  });
});
