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

async function glideTo(page: Page, selector: string, pauseMs = 1300): Promise<void> {
  const loc = page.locator(selector).first();
  if ((await loc.count()) === 0) return;
  await loc.evaluate((el) => {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  await page.waitForTimeout(pauseMs);
}

async function tapAndPause(page: Page, locator: Locator, pauseMs = 1200): Promise<void> {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  }
  await locator.click();
  await page.waitForTimeout(pauseMs);
}

async function playOpeningSampleAndTour(page: Page, mark: MarkFn): Promise<void> {
  // Beat 1: Mic-free 25-second sample speech on phone/desktop (so any judge sees the booth work)
  mark(1, '1 · Mic-free 25s sample in Speak Booth');
  await page.waitForTimeout(900);
  await glideTo(page, '#booth', 1200);
  const booth = page.locator('#booth');
  const sampleBtn = booth.getByRole('button', { name: /No mic\? Try a 25-second sample/i }).first();
  await expect(sampleBtn).toBeVisible({ timeout: 12_000 });
  await tapAndPause(page, sampleBtn, 500);
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(1800);

  // Beat 2: Practice Scorecard + /verify
  mark(2, '2 · Practice Scorecard & /verify');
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

  // Beat 3: WhatsApp preview (multilingual Hindi PNG with Week 51 stage)
  mark(3, '3 · Share card PNG (हिन्दी)');
  await page.goto(
    `${LIVE_URL}/api/card.png?topicId=stage-2&score=88&wpm=132&fillers=0&week=51&lang=hi-IN`,
    { waitUntil: 'load' },
  );
  await page.waitForTimeout(2200);

  await page.goto(LIVE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#stage-heading');
  await installCursorHighlight(page);

  // Beat 4: Guided tour + official India map + Hindi toggle
  mark(4, '4 · Tour, India map & Hindi UI');
  const tourBtn = page.getByRole('button', { name: /60-s tour|Take the 60-s tour/i }).first();
  if ((await tourBtn.count()) > 0) {
    await tapAndPause(page, tourBtn, 1300);
    const skipBtn = page.getByRole('button', { name: /Skip/i }).first();
    if ((await skipBtn.count()) > 0) await tapAndPause(page, skipBtn, 700);
  }
  const delhiHub = page.getByRole('button', { name: /Delhi NCR/i }).first();
  if ((await delhiHub.count()) > 0) {
    await tapAndPause(page, delhiHub, 1500);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
  }
  const hiBtn = page
    .locator('.site-header')
    .getByRole('button', { name: /हिन्दी \(Hindi\)/i })
    .first();
  if ((await hiBtn.count()) > 0) {
    await tapAndPause(page, hiBtn, 1600);
    const enBtn = page.locator('.site-header').getByRole('button', { name: 'English' }).first();
    if ((await enBtn.count()) > 0) await tapAndPause(page, enBtn, 700);
  }
}

async function playBoothModesBeats(page: Page, mark: MarkFn): Promise<void> {
  // Beat 5: This week's stage + हिन्दी Speak Booth with waveform + insights & ladder
  mark(5, "5 · This week's stage & हिन्दी Booth");
  await glideTo(page, '#booth', 1200);
  const booth = page.locator('#booth');
  const weeklyBtn = booth.getByRole('button', { name: /Take this week's stage/i }).first();
  if ((await weeklyBtn.count()) > 0) await tapAndPause(page, weeklyBtn, 1100);
  const hindiRadio = booth.getByRole('radio', { name: /Hindi/i });
  await expect(hindiRadio).toBeVisible({ timeout: 10_000 });
  await tapAndPause(page, hindiRadio, 900);
  await tapAndPause(page, booth.getByRole('button', { name: /Start 30s mic challenge/i }), 800);
  await expect(booth.getByRole('timer')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(2100);
  await tapAndPause(page, booth.getByRole('button', { name: /Finish & score now/i }), 1300);
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(1600);

  // Beat 6: Debate Duo + Mock Interview
  mark(6, '6 · Debate Duo & Mock Interview');
  const debateTab = booth.getByRole('tab', { name: /Debate Duo/i });
  await tapAndPause(page, debateTab, 1100);
  const sampleDebate = booth.getByRole('button', { name: /No mic\? Try a sample debate/i }).first();
  if ((await sampleDebate.count()) > 0) await tapAndPause(page, sampleDebate, 1400);

  const interviewTab = booth.getByRole('tab', { name: /Mock Interview/i });
  await tapAndPause(page, interviewTab, 1100);
  const sampleIv = booth.getByRole('button', { name: /No mic\? Try a sample interview/i }).first();
  if ((await sampleIv.count()) > 0) await tapAndPause(page, sampleIv, 1400);
}

async function playEcosystemAndOpsBeats(page: Page, isPhone: boolean, mark: MarkFn): Promise<void> {
  // Beat 7: Programmes + ⌘K
  mark(7, '7 · Programmes & ⌘K Find');
  await glideTo(page, '#programmes', 1200);
  const explorer = page.locator('#programmes');
  await expect(explorer.getByRole('button', { name: 'Soft Skills & Stage' })).toBeVisible({
    timeout: 12_000,
  });
  await tapAndPause(page, explorer.getByRole('button', { name: 'Soft Skills & Stage' }), 1100);
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: /Find anything/i });
  if ((await dialog.count()) > 0) {
    await page.waitForTimeout(700);
    await dialog.getByRole('combobox').fill('Debate');
    await page.waitForTimeout(1100);
    await page.keyboard.press('Escape');
  }

  // Beat 8: Campus enquiry -> /ops.html ("This device" or Sheet) -> /handoff.html
  mark(8, '8 · Campus enquiry → /ops → /handoff');
  await glideTo(page, '#colleges', 1100);
  const colleges = page.locator('#colleges');
  const campusName = colleges.getByLabel('Your name');
  if ((await campusName.count()) > 0) {
    await campusName.scrollIntoViewIfNeeded();
    await campusName.fill('Dr. Meera Nair');
    await colleges.getByLabel('Campus email').fill('meera@college.edu.in');
    await colleges.getByLabel('College / institution').fill("St. Xavier's College");
    await colleges.getByLabel('City').fill('Pune');
    await colleges.getByLabel('What would you like to launch?').fill('Campus chapter & debates.');
    await tapAndPause(
      page,
      colleges.getByRole('button', { name: /Request a campus chapter/i }),
      1400,
    );
  }
  await page.goto(`${LIVE_URL}/ops.html`, { waitUntil: 'load' });
  await page.waitForTimeout(2400);
  await page.goto(`${LIVE_URL}/handoff.html`, { waitUntil: 'load' });
  await page.waitForTimeout(2400);

  // Beat 9: Partners + one-pager + chapter kit + case study
  mark(9, '9 · Partners, Chapter Kit & Case Study');
  await page.goto(`${LIVE_URL}/partners.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1600);
  await page.goto(`${LIVE_URL}/chapter-kit.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1600);
  await page.goto(`${LIVE_URL}/case-study.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1600);

  // Beat 10: Phone app bar & Join
  mark(10, '10 · Phone app bar & Join free');
  await page.goto(LIVE_URL, { waitUntil: 'load' });
  await installCursorHighlight(page);
  if (isPhone) {
    await page.evaluate(() => {
      window.scrollTo(0, 500);
    });
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      window.scrollTo(0, 320);
    });
    await page.waitForTimeout(1400);
  }
  await glideTo(page, '#join', 2200);
}

async function runWalkthrough(page: Page, isPhone: boolean, marks: BeatMark[]): Promise<void> {
  const t0 = Date.now();
  const mark: MarkFn = (id, label) => {
    marks.push({ id, label, startSec: Math.max(0, (Date.now() - t0) / 1000) });
  };

  await installHindiSpeechMock(page);
  await page.goto(LIVE_URL, { waitUntil: 'load' });
  await page.waitForSelector('#stage-heading');
  await installCursorHighlight(page);

  await playOpeningSampleAndTour(page, mark);
  await playBoothModesBeats(page, mark);
  await playEcosystemAndOpsBeats(page, isPhone, mark);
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

test('record phone walkthrough (412x915)', async ({ browser }) => {
  test.setTimeout(300_000);
  await recordVariant(browser, 'phone', { width: 412, height: 915 });
});

test('record desktop walkthrough (1440x900)', async ({ browser }) => {
  test.setTimeout(300_000);
  await recordVariant(browser, 'desktop', { width: 1440, height: 900 });
});
