import { mkdirSync, unlinkSync } from 'node:fs';
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';

const LIVE_URL = process.env['DEMO_URL'] ?? 'https://interactup-woad.vercel.app';
const VIDEO_DIR = 'docs/video';

/** Injects a crisp marigold-and-ink cursor + tap ripple via CSSOM (CSP-safe). */
async function installCursorHighlight(page: Page): Promise<void> {
  await page.evaluate(() => {
    const dot = document.createElement('div');
    dot.id = 'iu-demo-cursor';
    Object.assign(dot.style, {
      position: 'fixed',
      top: '-40px',
      left: '-40px',
      width: '26px',
      height: '26px',
      borderRadius: '50%',
      background: 'rgba(242, 169, 34, 0.55)',
      border: '2.5px solid #0f3b2c',
      pointerEvents: 'none',
      zIndex: '99999',
      transform: 'translate(-50%, -50%) scale(1)',
      transition: 'left 110ms ease-out, top 110ms ease-out, transform 140ms ease-out',
    });
    document.body.appendChild(dot);
    window.addEventListener('pointermove', (e) => {
      dot.style.left = `${String(e.clientX)}px`;
      dot.style.top = `${String(e.clientY)}px`;
    });
    window.addEventListener('pointerdown', (e) => {
      dot.style.left = `${String(e.clientX)}px`;
      dot.style.top = `${String(e.clientY)}px`;
      dot.style.transform = 'translate(-50%, -50%) scale(1.45)';
      dot.style.background = 'rgba(242, 169, 34, 0.85)';
      window.setTimeout(() => {
        dot.style.transform = 'translate(-50%, -50%) scale(1)';
        dot.style.background = 'rgba(242, 169, 34, 0.55)';
      }, 240);
    });
  });
}

/** Smoothly scrolls to a section selector and pauses so viewers can read the beat. */
async function glideTo(page: Page, selector: string, pauseMs = 1200): Promise<void> {
  const loc = page.locator(selector).first();
  if ((await loc.count()) === 0) return;
  await loc.evaluate((el) => {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  await page.waitForTimeout(pauseMs);
}

/** Moves the visible cursor onto an element, clicks it, and pauses cleanly. */
async function tapAndPause(page: Page, locator: Locator, pauseMs = 1200): Promise<void> {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
  }
  await locator.click();
  await page.waitForTimeout(pauseMs);
}

async function runWalkthrough(page: Page, isPhone: boolean): Promise<void> {
  await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#stage-heading');
  await page.waitForTimeout(1200);
  await installCursorHighlight(page);

  // Beat 1: Hero + official India map hub interaction
  const x1 = isPhone ? 180 : 420;
  const x2 = isPhone ? 310 : 1080;
  await page.mouse.move(x1, 280, { steps: 14 });
  await page.waitForTimeout(1200);
  await page.mouse.move(x2, 360, { steps: 16 });
  await page.waitForTimeout(1200);
  const delhiHub = page.getByRole('button', { name: /Delhi NCR/i }).first();
  if ((await delhiHub.count()) > 0) {
    await tapAndPause(page, delhiHub, 1400);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
  }

  // Beat 2: Audience lens — pick "Company"
  await glideTo(page, '#lens', 1200);
  await tapAndPause(page, page.getByRole('radio', { name: /Company/i }), 1400);

  // Beat 3: Speak Booth — typed mode, result card, coach panel, share card
  await glideTo(page, '#booth', 1300);
  const booth = page.locator('#booth');
  await expect(booth.getByRole('button', { name: 'New topic' })).toBeVisible({ timeout: 10_000 });
  await tapAndPause(page, booth.getByRole('button', { name: 'New topic' }), 1100);
  await tapAndPause(page, booth.getByRole('button', { name: 'Type instead' }), 1100);
  await booth
    .getByLabel(/Type what you would say/i)
    .pressSequentially(
      'Starting before you feel ready is how every confident speaker begins. ' +
        'Um, like, at our campus chapter students stepped on stage and left leading real projects.',
      { delay: 22 },
    );
  await page.waitForTimeout(1000);
  await tapAndPause(page, booth.getByRole('button', { name: 'Score my response' }), 1800);
  await expect(booth.getByText('out of 100')).toBeVisible();
  await page.waitForTimeout(1600);
  const shareCardBtn = booth.getByRole('button', { name: /Share my card/i });
  if ((await shareCardBtn.count()) > 0) {
    await tapAndPause(page, shareCardBtn, 1400);
  }

  // Beat 4: Programme Explorer filter
  await glideTo(page, '#programmes', 1300);
  const explorer = page.locator('#programmes');
  await expect(explorer.getByRole('button', { name: 'Soft Skills & Stage' })).toBeVisible({
    timeout: 10_000,
  });
  await tapAndPause(page, explorer.getByRole('button', { name: 'Soft Skills & Stage' }), 1200);
  await tapAndPause(page, explorer.getByRole('button', { name: 'Execution & Startups' }), 1200);
  await tapAndPause(page, explorer.getByRole('button', { name: 'All tracks' }), 1200);

  // Beat 5: Find Your Circle 3-question quiz
  await glideTo(page, '#circle', 1300);
  const circle = page.locator('#circle');
  await expect(circle.getByRole('button', { name: /Launch a startup/i })).toBeVisible({
    timeout: 10_000,
  });
  await tapAndPause(page, circle.getByRole('button', { name: /Launch a startup/i }), 1100);
  await tapAndPause(page, circle.getByRole('button', { name: /Hands-on execution/i }), 1100);
  await tapAndPause(page, circle.getByRole('button', { name: /6\+ hours/i }), 1500);
  await expect(circle.getByText('Your top 3 InteractUp circles')).toBeVisible();
  await page.waitForTimeout(1400);

  // Beat 6: Colleges + Campus Enquiry WhatsApp fallback
  await glideTo(page, '#colleges', 1300);
  const colleges = page.locator('#colleges');
  const campusName = colleges.getByLabel('Your name');
  if ((await campusName.count()) > 0) {
    await campusName.scrollIntoViewIfNeeded();
    await campusName.pressSequentially('Dr. Meera Nair', { delay: 25 });
    await colleges.getByLabel('Campus email').fill('meera@college.edu.in');
    await colleges.getByLabel('College / institution').fill("St. Xavier's College");
    await colleges.getByLabel('City').fill('Pune');
    await colleges
      .getByLabel('What would you like to launch?')
      .fill('Official campus chapter and speaking showcase.');
    await page.waitForTimeout(900);
    await tapAndPause(
      page,
      colleges.getByRole('button', { name: 'Request a campus chapter' }),
      1600,
    );
    await expect(colleges.getByRole('link', { name: /Send on WhatsApp to finish/i })).toBeVisible({
      timeout: 10_000,
    });
    await page.waitForTimeout(1400);
  }

  // Beat 7: Companies carousel -> "Scope a project" pre-selecting the brief
  await glideTo(page, '#companies', 1300);
  const companies = page.locator('#companies');
  const scopeBtn = companies.getByRole('button', { name: /Scope a project/i }).first();
  if ((await scopeBtn.count()) > 0) {
    await tapAndPause(page, scopeBtn, 1200);
  }
  await expect(companies.getByLabel('Company or brand name')).toBeVisible({ timeout: 10_000 });
  await companies
    .getByLabel('Company or brand name')
    .pressSequentially('Apex Retail India', { delay: 25 });
  await companies.getByLabel('Number of locations').fill('25');
  await companies.getByLabel('Your name').pressSequentially('Ananya Rao', { delay: 25 });
  await tapAndPause(page, companies.getByRole('button', { name: 'Bengaluru' }), 1000);
  await tapAndPause(page, companies.getByRole('button', { name: 'Generate WhatsApp brief' }), 1500);
  await expect(companies.getByRole('link', { name: 'Send brief on WhatsApp' })).toBeVisible();
  await page.waitForTimeout(1400);

  // Beat 8: Founders
  await glideTo(page, '#founders', 1500);

  // Beat 9: Join band
  await glideTo(page, '#join', 1800);
}

async function recordVariant(
  browser: Browser,
  name: 'phone' | 'desktop',
  viewport: { width: number; height: number },
): Promise<void> {
  mkdirSync(VIDEO_DIR, { recursive: true });
  const context = await browser.newContext({
    viewport,
    recordVideo: { dir: VIDEO_DIR, size: viewport },
  });
  const page = await context.newPage();
  const video = page.video();
  await runWalkthrough(page, name === 'phone');
  await context.close();
  if (video) {
    const rawPath = await video.path();
    await video.saveAs(`${VIDEO_DIR}/walkthrough-${name}.webm`);
    try {
      unlinkSync(rawPath);
    } catch {
      // Ignore if already removed
    }
  }
}

test('record Pixel 7 phone walkthrough (412x915)', async ({ browser }) => {
  test.setTimeout(240_000);
  await recordVariant(browser, 'phone', { width: 412, height: 915 });
});

test('record desktop walkthrough (1440x900)', async ({ browser }) => {
  test.setTimeout(240_000);
  await recordVariant(browser, 'desktop', { width: 1440, height: 900 });
});
