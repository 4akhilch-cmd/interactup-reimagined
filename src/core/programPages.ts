/**
 * @module core/programPages
 * Pure HTML, EducationalOccupationalProgram JSON-LD, and sitemap builders for
 * prerendering `/programmes/<slug>.html` from `src/content/programs.ts`.
 */
import type { Program } from '../content/programs';
import { AUDIENCE_LABELS, getTrackLabel } from './filter-programs';

/** Canonical production origin used in sitemap and canonical/OG tags. */
export const SITE_ORIGIN = 'https://interactup-woad.vercel.app';

/**
 * Escapes HTML special characters for safe static prerendering.
 * @param raw Plain text string.
 * @returns HTML-escaped string.
 */
export function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Selects up to 3 related programmes sharing a track or audience with `program`.
 * @param program Target programme.
 * @param all All InteractUp programmes.
 * @returns 2–3 related programmes.
 */
export function pickRelatedPrograms(program: Program, all: readonly Program[]): readonly Program[] {
  const others = all.filter((p) => p.id !== program.id);
  const scored = others.map((p) => {
    const trackScore = p.track === program.track ? 3 : 0;
    const audScore = p.audiences.filter((a) => program.audiences.includes(a)).length;
    return { p, score: trackScore + audScore };
  });
  return scored
    .toSorted((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => entry.p);
}

/**
 * Builds an honest `EducationalOccupationalProgram` JSON-LD object using only
 * real fields from `src/content/programs.ts` (no invented dates or prices).
 * @param program Target programme.
 * @returns Serializable JSON-LD object.
 */
export function buildProgramJsonLd(program: Program): Record<string, unknown> {
  const canonical = `${SITE_ORIGIN}/programmes/${program.id}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOccupationalProgram',
    name: program.name,
    description: program.summary,
    url: canonical,
    programType: getTrackLabel(program.track),
    provider: {
      '@type': 'Organization',
      name: 'InteractUp',
      url: SITE_ORIGIN,
    },
    audience: {
      '@type': 'Audience',
      audienceType: program.audiences.map((a) => AUDIENCE_LABELS[a]).join(', '),
    },
    isAccessibleForFree: true,
  };
}

function renderRelatedCards(related: readonly Program[]): string {
  return related
    .map(
      (r) => `<a class="pg-rel-card" href="/programmes/${escapeHtml(r.id)}">
            <span class="pg-kicker">${escapeHtml(getTrackLabel(r.track))}</span>
            <h3>${escapeHtml(r.name)}</h3>
            <p>${escapeHtml(r.summary)}</p>
          </a>`,
    )
    .join('\n          ');
}

function renderProgramHead(program: Program): string {
  const title = `${program.name} — InteractUp`;
  const canonical = `${SITE_ORIGIN}/programmes/${program.id}`;
  return `<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(program.summary)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(program.summary)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${SITE_ORIGIN}/og.png" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="stylesheet" href="/programmes/programme.css" />
    <link rel="alternate" type="application/ld+json" href="/programmes/${escapeHtml(program.id)}.jsonld" />
  </head>`;
}

function renderProgramHero(program: Program): string {
  const trackLabel = getTrackLabel(program.track);
  const audienceTags = program.audiences
    .map((a) => `<li class="pg-tag">${escapeHtml(AUDIENCE_LABELS[a])}</li>`)
    .join('');
  return `<article class="pg-hero">
          <p class="pg-kicker">${escapeHtml(trackLabel)} · ${escapeHtml(program.kicker)}</p>
          <h1>${escapeHtml(program.name)}</h1>
          <p class="pg-summary">${escapeHtml(program.summary)}</p>
          <div class="pg-meta">
            <span class="pg-meta-label">Who it is for:</span>
            <ul class="pg-tags">${audienceTags}</ul>
          </div>
          <div class="pg-actions">
            <a class="pg-btn-ink" href="${escapeHtml(program.cta.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(program.cta.label)} for ${escapeHtml(program.name)} ↗</a>
            <a class="pg-btn-outline" href="/#booth">Try the Speak Booth</a>
          </div>
        </article>`;
}

/**
 * Renders the full CSP-compliant Paper + Poster HTML document for one programme.
 * @param program Target programme.
 * @param all All programmes (used to pick 2–3 related programmes).
 * @returns Static HTML string.
 */
export function renderProgramHtml(program: Program, all: readonly Program[]): string {
  const relatedHtml = renderRelatedCards(pickRelatedPrograms(program, all));
  return `<!doctype html>
<html lang="en">
  ${renderProgramHead(program)}
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="pg-header">
      <div class="pg-container pg-nav">
        <a class="pg-brand" href="/"><span class="pg-mark" aria-hidden="true">IU</span><span>InteractUp</span></a>
        <a class="pg-back" href="/#programmes">All 13 programmes →</a>
      </div>
    </header>
    <main id="main" class="pg-main">
      <div class="pg-container">
        <nav class="pg-crumbs" aria-label="Breadcrumb">
          <ol>
            <li><a href="/">Home</a></li>
            <li><a href="/#programmes">Programmes</a></li>
            <li aria-current="page">${escapeHtml(program.name)}</li>
          </ol>
        </nav>
        ${renderProgramHero(program)}
        <section class="pg-related" aria-labelledby="related-heading">
          <h2 id="related-heading">Related InteractUp programmes</h2>
          <div class="pg-rel-grid">
          ${relatedHtml}
          </div>
        </section>
      </div>
    </main>
  </body>
</html>
`;
}

/**
 * Generates `public/sitemap.xml` listing the homepage, static pages, and all 13 programmes.
 * @param programs All InteractUp programmes.
 * @param lastmod ISO date string (`YYYY-MM-DD`).
 * @returns Sitemap XML string.
 */
export function buildSitemapXml(programs: readonly Program[], lastmod = '2026-12-15'): string {
  const staticEntries = [
    { loc: `${SITE_ORIGIN}/`, priority: '1.0' },
    { loc: `${SITE_ORIGIN}/judge`, priority: '0.9' },
    { loc: `${SITE_ORIGIN}/partners`, priority: '0.8' },
    { loc: `${SITE_ORIGIN}/case-study`, priority: '0.8' },
    { loc: `${SITE_ORIGIN}/ops`, priority: '0.5' },
  ];
  const progEntries = programs.map((p) => ({
    loc: `${SITE_ORIGIN}/programmes/${p.id}`,
    priority: '0.7',
  }));
  const urls = [...staticEntries, ...progEntries]
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
