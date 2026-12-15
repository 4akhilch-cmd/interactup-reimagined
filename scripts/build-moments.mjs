/**
 * @file One-off build script that converts curated InteractUp community photos
 * into 640w and 1280w WebP assets (quality 72) in `public/moments/` and writes
 * `public/moments/SOURCES.md` mapping every source URL to its output files.
 * Run with: `npx --yes -p sharp node scripts/build-moments.mjs`
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const sharp = require('sharp');

const OUT_DIR = path.resolve('public/moments');
const QUALITY = 72;
const WIDTHS = [640, 1280];

const CURATED = [
  { id: 'moment-01', src: 'https://interactup.in/assets/initiatives/core-community.jpg' },
  { id: 'moment-02', src: 'https://interactup.in/assets/initiatives/fluency.jpg' },
  { id: 'moment-03', src: 'https://interactup.in/assets/initiatives/theatre-group.jpg' },
  { id: 'moment-04', src: 'https://interactup.in/assets/initiatives/inspire-talk.jpg' },
  { id: 'moment-05', src: 'https://interactup.in/assets/initiatives/professionals.jpg' },
  { id: 'moment-06', src: 'https://interactup.in/assets/initiatives/mind-nutrients.jpg' },
  { id: 'moment-07', src: 'https://interactup.in/assets/initiatives/linkedin-branding.jpg' },
  { id: 'moment-08', src: 'https://interactup.in/assets/initiatives/live-projects.jpg' },
  { id: 'moment-09', src: 'https://interactup.in/assets/initiatives/blueprint-syndicate.jpg' },
  { id: 'moment-10', src: 'https://interactup.in/assets/initiatives/connect-circle.jpg' },
  { id: 'moment-11', src: 'https://interactup.in/assets/initiatives/interactup-social.jpg' },
  { id: 'moment-12', src: 'https://interactup.in/assets/initiatives/interactup-international.jpg' },
];

await mkdir(OUT_DIR, { recursive: true });

const rows = [
  '# InteractUp Moments — Photo Sources',
  '',
  'All images were downloaded directly from `https://interactup.in` and converted to 640w and 1280w WebP (quality 72) with `sharp`.',
  'Event posters with text overlays (`assets/gallery/*.png`) and photos showing third-party expo logos (`startup-group.jpg`) were skipped.',
  '',
  '| ID | Source URL | Output Files | Dimensions (640w / 1280w) |',
  '|---|---|---|---|',
];

for (const item of CURATED) {
  const res = await fetch(item.src);
  if (!res.ok) throw new Error(`Failed to fetch ${item.src}: ${String(res.status)}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const dims = [];
  for (const width of WIDTHS) {
    const outFile = `${item.id}-${String(width)}.webp`;
    const info = await sharp(buf)
      .resize({ width, withoutEnlargement: false })
      .webp({ quality: QUALITY })
      .toFile(path.join(OUT_DIR, outFile));
    dims.push(`${String(info.width)}x${String(info.height)}`);
  }
  rows.push(
    `| ${item.id} | ${item.src} | \`${item.id}-640.webp\`, \`${item.id}-1280.webp\` | ${dims.join(' / ')} |`,
  );
  console.log(`Built ${item.id}: ${dims.join(' / ')}`);
}

await writeFile(path.join(OUT_DIR, 'SOURCES.md'), `${rows.join('\n')}\n`, 'utf8');
console.log('Wrote public/moments/SOURCES.md');
