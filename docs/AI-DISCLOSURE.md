# AI & Tooling Disclosure

This document discloses the engineering tools, AI assistants, runtime AI usage, human decision-making, and content provenance for the InteractUp (**Paper + Poster / "Step into the Spotlight"**) website redesign submission.

## Technical Stack & Engineering Tools

- **Frontend & UI:** React 19, TypeScript (strict), Vite 8, `motion` (Framer Motion), `zod` (v4), self-hosted Latin-subset fonts (`@fontsource/anton`, `@fontsource/instrument-serif`, `@fontsource/inter-tight`, `@fontsource/jetbrains-mono`), and an official Survey of India SVG outline map.
- **Backend & Serverless:** Vercel Functions (`api/health.ts`, `api/coach.ts`, `api/enquiry.ts`, `api/card.ts`, `api/events.ics.ts`) with `@google/genai`, strict Zod validation, per-IP sliding-window rate limiting, and zero-env-var deterministic fallbacks.
- **Testing & Quality Gates:** Vitest + v8 coverage (95% threshold across statements, branches, functions, lines), Testing Library, Playwright E2E + video walkthrough recording, `@axe-core/playwright` (WCAG 2.2 AA), ESLint (`typescript-eslint`, `sonarjs`, `jsdoc`), Prettier, `jscpd` (0% duplicate threshold), and Lighthouse.
- **Hosting & Deployment:** Vercel (`https://interactup-woad.vercel.app`).

## AI Tools Used

- **Google Antigravity (Gemini):** code implementation, refactoring, serverless API authoring, automated unit/E2E/demo test authoring, and performance optimization.
- **Gemini API at Runtime (`gemini-2.5-flash` via `@google/genai`):** powers `POST /api/coach` to generate structured, Indian-English-aware public speaking feedback (2 strengths, 2 fixes, 1 next drill, 1 sharper rewrite) when `GEMINI_API_KEY` is configured on the server. When no key is set — or if the upstream call times out or returns invalid JSON — `/api/coach` falls back transparently to deterministic rule-based coaching (`source: "rules"`) and labels the panel honestly (_"AI coach"_ vs _"Quick feedback"_).

## What Humans Decided & Verified

- **Editorial Direction ("Paper + Poster"):** pivoted away from generic dark-mode tech aesthetics to a warm tactile print system (cream paper `#f3eee4`, ink `#141414`, forest poster `#0f3b2c`, vermilion `#e0480f`, marigold `#f2a900`) inspired by Indian campus noticeboards and literary zines.
- **Audience Architecture:** defined the 4-audience lens (`Student`, `College`, `Company`, `Founder & Community`), URL-persisted section reordering (`?for=`), and dedicated interactive workflows for each group.
- **Content Verification:** audited `https://interactup.in` directly and retained only verified statistics, 13 real programmes, 4 open Unstop competitions, official Google Form URLs, WhatsApp deep links, and campus chapter steps. No testimonials, metrics, or dates were invented.

## Content & Image Provenance

- Every statistic, programme description, Unstop competition link, Google Form URL, WhatsApp link, and campus benefit is sourced directly from [www.interactup.in](https://www.interactup.in).
- All 12 programme photographs in `public/moments/` (`640w` WebP) are **InteractUp's own site images**, documented in [public/moments/SOURCES.md](../public/moments/SOURCES.md).
- The India map boundary in `src/scene/indiaBoundary.ts` uses the official Survey of India outline.
