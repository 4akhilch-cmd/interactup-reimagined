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

/** Installs deterministic Hindi SpeechRecognition so the Speak Booth runs live with waveform. */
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

async function glideTo(page: Page, selector: string, pauseMs = 1500): Promise<void> {
  const loc = page.locator(selector).first();
  if ((await loc.count()) === 0) return;
  await loc.evaluate((el) => {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  await page.waitForTimeout(pauseMs);
}

async function tapAndPause(page: Page, locator: Locator, pauseMs = 1300): Promise<void> {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
  }
  await locator.click();
  await page.waitForTimeout(pauseMs);
}

async function playIntroBeats(page: Page, mark: MarkFn): Promise<void> {
  // Beat 1: Tour start
  mark(1, '1 · Guided tour');
  await page.waitForTimeout(1400);
  const tourBtn = page.getByRole('button', { name: /60-s tour|Take the 60-s tour/i }).first();
  if ((await tourBtn.count()) > 0) {
    await tapAndPause(page, tourBtn, 1600);
    const nextBtn = page.getByRole('button', { name: /Next/i }).first();
    if ((await nextBtn.count()) > 0) await tapAndPause(page, nextBtn, 1400);
    const skipBtn = page.getByRole('button', { name: /Skip/i }).first();
    if ((await skipBtn.count()) > 0) await tapAndPause(page, skipBtn, 900);
  }

  // Beat 2: Map city
  mark(2, '2 · Official India map');
  await glideTo(page, '#stage', 900);
  const delhiHub = page.getByRole('button', { name: /Delhi NCR/i }).first();
  if ((await delhiHub.count()) > 0) {
    await tapAndPause(page, delhiHub, 1800);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
  }

  // Beat 3: Hindi toggle
  mark(3, '3 · Hindi UI toggle');
  const hiBtn = page
    .locator('.site-header')
    .getByRole('button', { name: /हिन्दी \(Hindi\)/i })
    .first();
  if ((await hiBtn.count()) > 0) {
    await tapAndPause(page, hiBtn, 1800);
    const enBtn = page.locator('.site-header').getByRole('button', { name: 'English' }).first();
    if ((await enBtn.count()) > 0) await tapAndPause(page, enBtn, 900);
  }
}

async function playBoothBeats(page: Page, mark: MarkFn): Promise<void> {
  // Beat 4: This week's stage
  mark(4, "4 · This week's stage");
  await glideTo(page, '#booth', 1400);
  const booth = page.locator('#booth');
  const weeklyBtn = booth.getByRole('button', { name: /Take this week's stage/i }).first();
  await expect(weeklyBtn).toBeVisible({ timeout: 12_000 });
  await tapAndPause(page, weeklyBtn, 1600);

  // Beat 5: Booth in हिन्दी with waveform
  mark(5, '5 · Speak Booth in हिन्दी');
  const hindiRadio = booth.getByRole('radio', { name: /Hindi/i });
  await expect(hindiRadio).toBeVisible({ timeout: 10_000 });
  await tapAndPause(page, hindiRadio, 1100);
  await tapAndPause(page, booth.getByRole('button', { name: /Start 30s mic challenge/i }), 900);
  await expect(booth.getByRole('timer')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(2400);
  await tapAndPause(page, booth.getByRole('button', { name: /Finish & score now/i }), 1500);
  await expect(booth.getByText('out of 100', { exact: true })).toBeVisible({ timeout: 10_000 });

  // Beat 6: Insights + Stage Ladder
  mark(6, '6 · Insights & 30-day ladder');
  const ladder = booth.locator('.sb-ladder, .sb-insights').first();
  if ((await ladder.count()) > 0) {
    await ladder.scrollIntoViewIfNeeded();
  }
  await page.waitForTimeout(2200);

  // Beat 7: Certificate + Verify
  mark(7, '7 · Practice certificate & verify');
  const certInput = booth.locator('#sb-cert-name');
  if ((await certInput.count()) > 0) {
    await certInput.scrollIntoViewIfNeeded();
    await certInput.fill('Asha Rao');
    await tapAndPause(page, booth.getByRole('button', { name: /Create practice record/i }), 1400);
    const certLink = booth.getByRole('link', { name: /Open A4 certificate/i }).first();
    if ((await certLink.count()) > 0) {
      const verifyHref = await certLink.getAttribute('href');
      if (verifyHref) {
        await page.goto(verifyHref, { waitUntil: 'networkidle' });
        await page.waitForTimeout(2200);
      }
    }
  }

  // Beat 8: WhatsApp preview (multilingual PNG)
  mark(8, '8 · Share card PNG (हिन्दी)');
  await page.goto(
    `${LIVE_URL}/api/card.png?topicId=stage-2&score=88&wpm=132&fillers=0&week=51&lang=hi-IN`,
    { waitUntil: 'networkidle' },
  );
  await page.waitForTimeout(2400);

  await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await installCursorHighlight(page);
  await glideTo(page, '#booth', 1100);

  // Beat 9: Debate Duo
  mark(9, '9 · Debate Duo');
  const debateTab = page.locator('#booth').getByRole('tab', { name: /Debate Duo/i });
  await expect(debateTab).toBeVisible({ timeout: 12_000 });
  await tapAndPause(page, debateTab, 1400);
  const tossBtn = page
    .locator('#booth')
    .getByRole('button', { name: /Toss coin/i })
    .first();
  if ((await tossBtn.count()) > 0) await tapAndPause(page, tossBtn, 1400);

  // Beat 10: Mock Interview
  mark(10, '10 · Mock Interview');
  const interviewTab = page.locator('#booth').getByRole('tab', { name: /Mock Interview/i });
  await tapAndPause(page, interviewTab, 1800);
}

async function playEcosystemBeats(page: Page, mark: MarkFn): Promise<void> {
  // Beat 11: Programmes + ⌘K
  mark(11, '11 · Programmes & ⌘K Find');
  await glideTo(page, '#programmes', 1400);
  const explorer = page.locator('#programmes');
  await expect(explorer.getByRole('button', { name: 'Soft Skills & Stage' })).toBeVisible({
    timeout: 12_000,
  });
  await tapAndPause(page, explorer.getByRole('button', { name: 'Soft Skills & Stage' }), 1300);
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: /Find anything/i });
  if ((await dialog.count()) > 0) {
    await page.waitForTimeout(900);
    await dialog.getByRole('combobox').fill('Debate');
    await page.waitForTimeout(1300);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(700);
  }

  // Beat 12: Partners + one-pager
  mark(12, '12 · Partners & A4 one-pager');
  await glideTo(page, '#partners', 1500);
  const partners = page.locator('#partners');
  const briefAnchor = partners.locator('.pbb-shell, .lf-skeleton').first();
  if ((await briefAnchor.count()) > 0) await briefAnchor.scrollIntoViewIfNeeded();
  await expect(partners.getByLabel('Company or brand name')).toBeVisible({ timeout: 12_000 });
  await page.waitForTimeout(1200);

  await page.goto(`${LIVE_URL}/partners.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2200);

  // Beat 13: Chapter kit poster
  mark(13, '13 · Campus Chapter Kit poster');
  await page.goto(`${LIVE_URL}/chapter-kit.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2400);

  // Beat 14: Case study
  mark(14, '14 · Engineering case study');
  await page.goto(`${LIVE_URL}/case-study.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2400);
}

async function playClosingBeats(page: Page, isPhone: boolean, mark: MarkFn): Promise<void> {
  await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await installCursorHighlight(page);

  // Beat 15: Phone app bar (highlighted on phone, scroll-up reveal)
  mark(15, '15 · Phone app bottom bar');
  if (isPhone) {
    await page.evaluate(() => {
      window.scrollTo(0, 500);
    });
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      window.scrollTo(0, 320);
    });
    await page.waitForTimeout(1600);
    const barFind = page
      .getByRole('navigation', { name: 'Quick navigation' })
      .getByRole('button', { name: 'Find' });
    if ((await barFind.count()) > 0) {
      await tapAndPause(page, barFind, 1200);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
    }
  } else {
    await glideTo(page, '#founders', 1500);
  }

  // Beat 16: Join band
  mark(16, '16 · Join InteractUp free');
  await glideTo(page, '#join', 2600);
}

async function runWalkthrough(page: Page, isPhone: boolean, marks: BeatMark[]): Promise<void> {
  const t0 = Date.now();
  const mark: MarkFn = (id, label) => {
    marks.push({ id, label, startSec: Math.max(0, (Date.now() - t0) / 1000) });
  };

  await installHindiSpeechMock(page);
  await page.goto(LIVE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#stage-heading');
  await installCursorHighlight(page);

  await playIntroBeats(page, mark);
  await playBoothBeats(page, mark);
  await playEcosystemBeats(page, mark);
  await playClosingBeats(page, isPhone, mark);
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
