import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';

const LIVE_URL = process.env['DEMO_URL'] ?? 'https://interactup-woad.vercel.app';
const VIDEO_DIR = 'docs/video';
const BEAT_TIMINGS_OUT = process.env['BEAT_TIMINGS_OUT'] ?? '';

interface BeatMark {
  readonly id: number;
  readonly label: string;
  readonly startSec: number;
}

/** Injects a CSP-safe marigold-and-ink cursor + tap ripple via CSSOM. */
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
      dot.style.transform = 'translate(-50%, -50%) scale(1.48)';
      dot.style.background = 'rgba(242, 169, 34, 0.88)';
      window.setTimeout(() => {
        dot.style.transform = 'translate(-50%, -50%) scale(1)';
        dot.style.background = 'rgba(242, 169, 34, 0.55)';
      }, 240);
    });
  });
}

/** Installs a deterministic SpeechRecognition mock so Beat 4 speaks Hindi live on screen. */
async function installHindiSpeechMock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    class DemoHindiRecognition {
      lang = 'hi-IN';
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start(): void {
        window.setTimeout(() => {
          this.onresult?.({
            results: [
              {
                0: { transcript: 'आज मंच पर बोलना हर छात्र के लिए' },
                isFinal: false,
              },
            ],
          });
        }, 700);
        window.setTimeout(() => {
          this.onresult?.({
            results: [
              {
                0: {
                  transcript:
                    'आज मंच पर बोलना हर छात्र के लिए आत्मविश्वास बढ़ाता है। इंटरैक्टअप पर हम हर सप्ताहांत नए विषयों पर अभ्यास करते हैं।',
                },
                isFinal: true,
              },
            ],
          });
        }, 1800);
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
      value: DemoHindiRecognition,
    });
    Object.defineProperty(window, 'webkitSpeechRecognition', {
      configurable: true,
      value: DemoHindiRecognition,
    });
  });
}

async function glideTo(page: Page, selector: string, pauseMs = 2000): Promise<void> {
  const loc = page.locator(selector).first();
  if ((await loc.count()) === 0) return;
  await loc.evaluate((el) => {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  await page.waitForTimeout(pauseMs);
}

async function tapAndPause(page: Page, locator: Locator, pauseMs = 1500): Promise<void> {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
  }
  await locator.click();
  await page.waitForTimeout(pauseMs);
}

async function runWalkthrough(page: Page, isPhone: boolean, marks: BeatMark[]): Promise<void> {
  const t0 = Date.now();
  const mark = (id: number, label: string): void => {
    marks.push({ id, label, startSec: Math.max(0, (Date.now() - t0) / 1000) });
  };

  await installHindiSpeechMock(page);
  await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#stage-heading');
  await installCursorHighlight(page);

  // Beat 1: Hero + official India map -> tap Delhi NCR -> close
  mark(1, '1 · Official map, tap a city');
  await page.waitForTimeout(2200);
  await page.mouse.move(isPhone ? 190 : 520, 300, { steps: 14 });
  await page.waitForTimeout(1400);
  const delhiHub = page.getByRole('button', { name: /Delhi NCR/i }).first();
  if ((await delhiHub.count()) > 0) {
    await tapAndPause(page, delhiHub, 2600);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1400);
  }

  // Beat 2: Stats poster band (let marquee run 2+ s)
  mark(2, '2 · Stats poster band');
  await glideTo(page, '.stats-band, .stats-ticker', 3200);

  // Beat 3: Audience lens -> Student -> "What you get as a member"
  mark(3, '3 · Student lens & member benefits');
  await glideTo(page, '#lens', 1800);
  await tapAndPause(page, page.getByRole('radio', { name: /Student/i }), 2200);
  const benefits = page.getByText(/What you get as a member/i).first();
  if ((await benefits.count()) > 0) {
    await benefits.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2800);
  }

  // Beat 4: 7-language Speak Booth -> Hindi -> mocked Hindi speech -> result + coach -> Share my card -> /api/card
  mark(4, '4 · 7-language Speak Booth (Hindi)');
  await glideTo(page, '#booth', 2000);
  const booth = page.locator('#booth');
  const hindiRadio = booth.getByRole('radio', { name: /Hindi/i });
  await expect(hindiRadio).toBeVisible({ timeout: 12_000 });
  await tapAndPause(page, hindiRadio, 1800);
  await tapAndPause(page, booth.getByRole('button', { name: 'Start 30s mic challenge' }), 1400);
  await expect(booth.getByRole('timer')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(2600);
  await tapAndPause(page, booth.getByRole('button', { name: 'Finish & score now' }), 2400);
  await expect(booth.getByText('out of 100')).toBeVisible();
  await page.waitForTimeout(2600);
  const shareCardBtn = booth.getByRole('button', { name: /Share my card/i });
  if ((await shareCardBtn.count()) > 0) {
    await tapAndPause(page, shareCardBtn, 1600);
  }
  await page.goto(`${LIVE_URL}/api/card?topicId=stage-1&score=86&wpm=132&fillers=0`, {
    waitUntil: 'networkidle',
  });
  await expect(page.locator('svg')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('parsererror')).toHaveCount(0);
  await page.waitForTimeout(3000);
  await page.goto(`${LIVE_URL}/?for=student`, { waitUntil: 'networkidle' });
  await installCursorHighlight(page);
  await page.waitForTimeout(1000);

  // Beat 5: Programme Explorer -> filter one track
  mark(5, '5 · Programme Explorer');
  await glideTo(page, '#programmes', 2000);
  const explorer = page.locator('#programmes');
  await expect(explorer.getByRole('button', { name: 'Soft Skills & Stage' })).toBeVisible({
    timeout: 12_000,
  });
  await tapAndPause(page, explorer.getByRole('button', { name: 'Soft Skills & Stage' }), 2200);
  await tapAndPause(page, explorer.getByRole('button', { name: 'All tracks' }), 1800);

  // Beat 6: Find Your Circle -> 3 questions -> top 3
  mark(6, '6 · Find Your Circle quiz');
  await glideTo(page, '#circle', 2000);
  const circle = page.locator('#circle');
  await expect(circle.getByRole('button', { name: /Launch a startup/i })).toBeVisible({
    timeout: 12_000,
  });
  await tapAndPause(page, circle.getByRole('button', { name: /Launch a startup/i }), 1500);
  await tapAndPause(page, circle.getByRole('button', { name: /Hands-on execution/i }), 1500);
  await tapAndPause(page, circle.getByRole('button', { name: /6\+ hours/i }), 2600);
  await expect(circle.getByText('Your top 3 InteractUp circles')).toBeVisible();
  await page.waitForTimeout(2000);

  // Beat 7: Competitions strip
  mark(7, '7 · Live Unstop competitions');
  await glideTo(page, '#competitions', 3000);

  // Beat 8: Colleges -> open 2 benefits -> Start a chapter / campus enquiry
  mark(8, '8 · Colleges & campus chapter');
  await glideTo(page, '#colleges', 2000);
  const colleges = page.locator('#colleges');
  const tabs = colleges.locator('.stepper-tab');
  if ((await tabs.count()) >= 3) {
    await tapAndPause(page, tabs.nth(1), 1600);
    await tapAndPause(page, tabs.nth(2), 1800);
  }
  const campusName = colleges.getByLabel('Your name');
  if ((await campusName.count()) > 0) {
    await campusName.scrollIntoViewIfNeeded();
    await campusName.pressSequentially('Dr. Meera Nair', { delay: 30 });
    await colleges.getByLabel('Campus email').fill('meera@college.edu.in');
    await colleges.getByLabel('College / institution').fill("St. Xavier's College");
    await colleges.getByLabel('City').fill('Pune');
    await colleges.getByLabel('What would you like to launch?').fill('Campus chapter & debates.');
    await tapAndPause(
      page,
      colleges.getByRole('button', { name: 'Request a campus chapter' }),
      2200,
    );
  } else {
    const startChapter = colleges.getByRole('link', { name: /Start a chapter/i }).first();
    if ((await startChapter.count()) > 0) {
      await startChapter.scrollIntoViewIfNeeded();
      await page.waitForTimeout(2200);
    }
  }

  // Beat 9: Partners -> audience band -> ways to partner -> Scope a project -> brief -> one-pager
  mark(9, '9 · Partners, brief builder & one-pager');
  await glideTo(page, '#partners', 2400);
  const partners = page.locator('#partners');
  const waysHeading = partners.getByText(/Ways to partner|Partnership/i).first();
  if ((await waysHeading.count()) > 0) {
    await waysHeading.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);
  }
  const trackCard = partners.locator('.bento-card').nth(1);
  if ((await trackCard.count()) > 0) {
    await tapAndPause(page, trackCard, 1500);
  }
  const scopeBtn = partners.getByRole('button', { name: /Scope a project/i }).first();
  if ((await scopeBtn.count()) > 0) {
    await tapAndPause(page, scopeBtn, 400);
  }
  const briefAnchor = partners.locator('.lf-skeleton, .pbb-shell').first();
  if ((await briefAnchor.count()) > 0) {
    await briefAnchor.scrollIntoViewIfNeeded();
  }
  await expect(partners.getByLabel('Company or brand name')).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(1000);
  await partners
    .getByLabel('Company or brand name')
    .pressSequentially('Apex Retail India', { delay: 30 });
  await partners.getByLabel('Number of locations').fill('25');
  await partners.getByLabel('Your name').pressSequentially('Ananya Rao', { delay: 30 });
  await tapAndPause(page, partners.getByRole('button', { name: 'Bengaluru' }), 1300);
  await tapAndPause(page, partners.getByRole('button', { name: 'Generate WhatsApp brief' }), 2400);
  await expect(partners.getByRole('link', { name: 'Send brief on WhatsApp' })).toBeVisible();
  await page.waitForTimeout(2000);

  // Show the printable A4 Partner one-pager (/partners.html)
  await page.goto(`${LIVE_URL}/partners.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3400);
  await page.goto(`${LIVE_URL}/?for=student`, { waitUntil: 'networkidle' });
  await installCursorHighlight(page);

  // Beat 10: Founders strip -> final Join band
  mark(10, '10 · Founders & Join band');
  await glideTo(page, '#founders', 2800);
  await glideTo(page, '#join', 3400);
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
  const marks: BeatMark[] = [];
  await runWalkthrough(page, name === 'phone', marks);
  await context.close();
  if (name === 'desktop' && BEAT_TIMINGS_OUT) {
    writeFileSync(BEAT_TIMINGS_OUT, JSON.stringify(marks, null, 2), 'utf8');
  }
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
  test.setTimeout(300_000);
  await recordVariant(browser, 'phone', { width: 412, height: 915 });
});

test('record desktop walkthrough (1440x900)', async ({ browser }) => {
  test.setTimeout(300_000);
  await recordVariant(browser, 'desktop', { width: 1440, height: 900 });
});
