import { describe, expect, it } from 'vitest';
import { PROGRAMS } from '../../src/content/programs';
import {
  buildProgramJsonLd,
  buildSitemapXml,
  escapeHtml,
  pickRelatedPrograms,
  renderProgramHtml,
} from '../../src/core/programPages';

describe('core/programPages prerender helpers', () => {
  it('escapes HTML entities and builds valid JSON-LD + HTML + sitemap for all 13 programmes', () => {
    expect(escapeHtml(`<&>"'`)).toBe('&lt;&amp;&gt;&quot;&#39;');
    const first = PROGRAMS[0]!;
    const related = pickRelatedPrograms(first, PROGRAMS);
    expect(related.length).toBeGreaterThanOrEqual(2);
    expect(related.every((r) => r.id !== first.id)).toBe(true);

    const ld = buildProgramJsonLd(first);
    expect(ld['@type']).toBe('EducationalOccupationalProgram');
    expect(ld['name']).toBe(first.name);
    expect(ld['isAccessibleForFree']).toBe(true);

    const html = renderProgramHtml(first, PROGRAMS);
    expect(html).toContain(
      `<link rel="canonical" href="https://interactup-woad.vercel.app/programmes/${first.id}" />`,
    );
    expect(html).toContain(`/programmes/${first.id}.jsonld`);
    expect(html).toContain(first.cta.href);

    const xml = buildSitemapXml(PROGRAMS);
    expect(xml).toContain('https://interactup-woad.vercel.app/case-study');
    expect(xml).toContain('https://interactup-woad.vercel.app/partners');
    for (const p of PROGRAMS) {
      expect(xml).toContain(`/programmes/${p.id}</loc>`);
    }
  });
});
