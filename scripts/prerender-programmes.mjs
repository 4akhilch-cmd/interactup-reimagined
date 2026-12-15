/**
 * Build-time prerenderer for `/programmes/<slug>.html`, JSON-LD files, and `public/sitemap.xml`.
 * Uses Vite's `ssrLoadModule` so TypeScript path resolution matches the app build with zero extra deps.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  const { PROGRAMS } = await server.ssrLoadModule('/src/content/programs.ts');
  const { buildProgramJsonLd, buildSitemapXml, renderProgramHtml } = await server.ssrLoadModule(
    '/src/core/programPages.ts',
  );

  const outDir = resolve(process.cwd(), 'public/programmes');
  mkdirSync(outDir, { recursive: true });

  for (const program of PROGRAMS) {
    writeFileSync(resolve(outDir, `${program.id}.html`), renderProgramHtml(program, PROGRAMS));
    writeFileSync(
      resolve(outDir, `${program.id}.jsonld`),
      `${JSON.stringify(buildProgramJsonLd(program), null, 2)}\n`,
    );
  }

  writeFileSync(resolve(process.cwd(), 'public/sitemap.xml'), buildSitemapXml(PROGRAMS));
  console.log(`Prerendered ${String(PROGRAMS.length)} programme pages + sitemap.xml`);
} finally {
  await server.close();
}
