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

type MarkFn = (id: number, label: string) => void;

/** Injects a CSP-safe marigold-and-ink cursor + tap ripple via CSSOM. */
async function installCursorHighlight(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.getElementById('iu-demo-cursor')) return;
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

/** Installs deterministic Hindi SpeechRecognition so the Hindi Speak Booth beat runs live. */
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
            results: [{ 0: { transcript: 'आज मंच पर बोलना हर छात्र के लिए' }, isFinal: false }],
          });
        }, 650);
        window.setTimeout(() => {
          this.onresult?.({
            results: [
              {
                0: {
                  transcript:
                    'आज मंच पर बोलना हर छात्र के लिए आत्मविश्वास बढ़ाता है। इंटरैक्टअप पर हम हर सप्ताह नए विषयों पर अभ्यास करते हैं।',
                },
                isFinal: true,
              },
            ],
          });
        }, 1600);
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

async function glideTo(page: Page, selector: string, pauseMs = 1200): Promise<void> {
  const loc = page.locator(selector).first();
  if ((await loc.count()) === 0) return;
  await loc.evaluate((el) => {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  await page.waitForTimeout(pauseMs);
}

async function tapAndPause(page: Page, locator: Locator, pauseMs = 1100): Promise<void> {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  }
  await locator.click();
  await page.waitForTimeout(pauseMs);
}

async function playJudgeAndSampleBeats(page: Page, mark: MarkFn): Promise<void> {
  // Beat 1: /judge checklist ("0 of 6")
  mark(1, '1 · Judge checklist (/judge · 0 of 6)');
  await page.goto(`${LIVE_URL}/judge`, { waitUntil: 'load' });
  await installCursorHighlight(page);
  await page.waitForTimeout(2600);

  // Beat 2: Step 2 — Mic-free 25-second sample in Speak Booth
  mark(2, '2 · Mic-free 25s Speak Booth sample');
  await page.goto(LIVE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#stage-heading');
  await installCursorHighlight(page);
  await glideTo(page, '#booth', 1100);
  const booth = page.locator('#booth');
  const sampleBtn = booth.getByRole('button', { name: /No mic\? Try a 25-second sample/i }).first();
  await expect(sampleBtn).toBeVisible({ timeout: 12_000 });
  await tapAndPause(page, sampleBtn, 500);
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(1800);

  // Beat 3: Step 3 — Practice Scorecard + /verify + multilingual Hindi PNG share card
  mark(3, '3 · Practice Scorecard, /verify & हिन्दी PNG');
  const certInput = booth.locator('#sb-cert-name');
  if ((await certInput.count()) > 0) {
    await certInput.scrollIntoViewIfNeeded();
    await certInput.fill('Asha Rao');
    const createBtn = booth
      .getByRole('button', { name: /Create Practice Scorecard|Create practice record/i })
      .first();
    await tapAndPause(page, createBtn, 1200);
    const certLink = booth
      .getByRole('link', { name: /Open A4 Practice Scorecard|Open A4 certificate/i })
      .first();
    if ((await certLink.count()) > 0) {
      const verifyHref = await certLink.getAttribute('href');
      if (verifyHref) {
        await page.goto(verifyHref, { waitUntil: 'load' });
        await page.waitForTimeout(2000);
      }
    }
  }
  await page.goto(
    `${LIVE_URL}/api/card.png?topicId=stage-2&score=88&wpm=132&fillers=0&week=51&lang=hi-IN`,
    { waitUntil: 'load' },
  );
  await page.waitForTimeout(2100);
}

async function playHindiAndEcosystemBeats(page: Page, mark: MarkFn): Promise<void> {
  await page.goto(LIVE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#stage-heading');
  await installCursorHighlight(page);

  // Beat 4: Step 4 — Hindi UI toggle + India map + हिन्दी Speak Booth
  mark(4, '4 · Hindi UI toggle & हिन्दी Booth');
  const hiBtn = page
    .locator('.site-header')
    .getByRole('button', { name: /हिन्दी \(Hindi\)/i })
    .first();
  if ((await hiBtn.count()) > 0) {
    await tapAndPause(page, hiBtn, 1700);
  }
  const delhiHub = page.getByRole('button', { name: /Delhi NCR/i }).first();
  if ((await delhiHub.count()) > 0) {
    await tapAndPause(page, delhiHub, 1400);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
  }
  const enBtn = page.locator('.site-header').getByRole('button', { name: 'English' }).first();
  if ((await enBtn.count()) > 0) await tapAndPause(page, enBtn, 700);

  await glideTo(page, '#booth', 1100);
  const booth = page.locator('#booth');
  const weeklyBtn = booth.getByRole('button', { name: /Take this week's stage/i }).first();
  if ((await weeklyBtn.count()) > 0) await tapAndPause(page, weeklyBtn, 1000);
  const hindiRadio = booth.getByRole('radio', { name: /Hindi/i });
  await expect(hindiRadio).toBeVisible({ timeout: 10_000 });
  await tapAndPause(page, hindiRadio, 800);
  await tapAndPause(page, booth.getByRole('button', { name: /Start 30s mic challenge/i }), 800);
  await expect(booth.getByRole('timer')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(2000);
  await tapAndPause(page, booth.getByRole('button', { name: /Finish & score now/i }), 1200);
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1300);

  // Beat 5: Debate Duo + Mock Interview + Programmes + ⌘K
  mark(5, '5 · Debate Duo, Mock Interview & ⌘K');
  await tapAndPause(page, booth.getByRole('tab', { name: /Debate Duo/i }), 900);
  const sampleDebate = booth.getByRole('button', { name: /No mic\? Try a sample debate/i }).first();
  if ((await sampleDebate.count()) > 0) await tapAndPause(page, sampleDebate, 1300);

  await tapAndPause(page, booth.getByRole('tab', { name: /Mock Interview/i }), 900);
  const sampleIv = booth.getByRole('button', { name: /No mic\? Try a sample interview/i }).first();
  if ((await sampleIv.count()) > 0) await tapAndPause(page, sampleIv, 1300);

  await glideTo(page, '#programmes', 1100);
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: /Find anything/i });
  if ((await dialog.count()) > 0) {
    await page.waitForTimeout(600);
    await dialog.getByRole('combobox').fill('Debate');
    await page.waitForTimeout(1000);
    await page.keyboard.press('Escape');
  }
}

async function playOpsAndHandoffBeats(page: Page, isPhone: boolean, mark: MarkFn): Promise<void> {
  // Beat 6: Step 5 — Campus enquiry ("QA test – delete") -> /ops ("Connected — rows go to your Sheet")
  mark(6, '6 · Campus enquiry → /ops live Sheet');
  await glideTo(page, '#colleges', 1100);
  const colleges = page.locator('#colleges');
  const campusName = colleges.getByLabel('Your name');
  await expect(campusName).toBeVisible({ timeout: 12_000 });
  await campusName.scrollIntoViewIfNeeded();
  await campusName.fill('QA test – delete');
  await colleges.getByLabel('Campus email').fill('qa-test@interactup.in');
  await colleges.getByLabel('College / institution').fill('QA Test College');
  await colleges.getByLabel('City').fill('Pune');
  await colleges.getByLabel('What would you like to launch?').fill('QA test – delete');
  await tapAndPause(
    page,
    colleges.getByRole('button', { name: /Request a campus chapter/i }),
    1800,
  );

  await page.goto(`${LIVE_URL}/ops.html`, { waitUntil: 'load' });
  await page.waitForTimeout(2600);

  // Beat 7: Phone app bar + Partner one-pager + Chapter Kit + Case Study
  mark(7, '7 · Partners, Chapter Kit & Case Study');
  await page.goto(`${LIVE_URL}/partners.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.goto(`${LIVE_URL}/chapter-kit.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.goto(`${LIVE_URL}/case-study.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);

  if (isPhone) {
    await page.goto(LIVE_URL, { waitUntil: 'load' });
    await installCursorHighlight(page);
    await page.evaluate(() => {
      window.scrollTo(0, 500);
    });
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      window.scrollTo(0, 320);
    });
    await page.waitForTimeout(1400);
  }

  // Beat 8: End on /handoff
  mark(8, '8 · Founder Handoff Kit (/handoff)');
  await page.goto(`${LIVE_URL}/handoff.html`, { waitUntil: 'load' });
  await page.waitForTimeout(2800);
}

async function runWalkthrough(page: Page, isPhone: boolean, marks: BeatMark[]): Promise<void> {
  const t0 = Date.now();
  const mark: MarkFn = (id, label) => {
    marks.push({ id, label, startSec: Math.max(0, (Date.now() - t0) / 1000) });
  };

  await installHindiSpeechMock(page);
  await playJudgeAndSampleBeats(page, mark);
  await playHindiAndEcosystemBeats(page, mark);
  await playOpsAndHandoffBeats(page, isPhone, mark);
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
  if (name === 'phone' && BEAT_TIMINGS_OUT) {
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

test('record 3-second desktop hero opener (1440x900)', async ({ browser }) => {
  test.setTimeout(60_000);
  mkdirSync(VIDEO_DIR, { recursive: true });
  const viewport = { width: 1440, height: 900 };
  const context = await browser.newContext({
    viewport,
    recordVideo: { dir: VIDEO_DIR, size: viewport },
  });
  const page = await context.newPage();
  const video = page.video();
  await page.goto(LIVE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#stage-heading');
  await page.waitForTimeout(3200);
  await context.close();
  if (video) {
    const rawPath = await video.path();
    await video.saveAs(`${VIDEO_DIR}/hero-opener-desktop.webm`);
    try {
      unlinkSync(rawPath);
    } catch {
      // Ignore if already removed
    }
  }
});

test('record phone walkthrough (412x915)', async ({ browser }) => {
  test.setTimeout(300_000);
  await recordVariant(browser, 'phone', { width: 412, height: 915 });
});

test('record desktop walkthrough (1440x900)', async ({ browser }) => {
  test.setTimeout(300_000);
  await recordVariant(browser, 'desktop', { width: 1440, height: 900 });
});
