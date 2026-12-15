# InteractUp — "Step into the Spotlight"

**Live site:** [https://interactup-woad.vercel.app](https://interactup-woad.vercel.app) · **[Judging? Start here (60 s)](https://interactup-woad.vercel.app/judge)** · [Case Study](https://interactup-woad.vercel.app/case-study.html) · [Partner One-Pager (A4)](https://interactup-woad.vercel.app/partners.html) · [Ops Status](https://interactup-woad.vercel.app/ops.html)

![InteractUp hero in InteractUp's own brand: Montserrat headline "Start to be great.", violet WhatsApp CTA and real campus photos](docs/shots/final/hero-desktop.png)

A fast redesign of [interactup.in](https://www.interactup.in) in **InteractUp's own brand** (Montserrat + Inter, violet `#5B21B6`, emerald, crimson; flat, no glassmorphism) built for InteractUp's **6,000+ members**, **45+ campus chapters**, **120+ showcases**, and **13 specialised ecosystems** — using 100% real programmes, competitions, forms, and photography so InteractUp can ship it tomorrow.

---

## What's Inside

1. **Showpiece India map on the official Survey of India outline (glowing dot matrix, pulsing chapter hubs, live arcs) & 4-audience lens (`?for=`)** — tap Delhi NCR, Mumbai · Pune, Bengaluru, or Kolkata on the Survey of India outline, or pick _Student, College, Company, or Founder_ to reorder every section around your goal.
2. **7-language Speak Booth + AI coach (`#booth`)** — 30-second impromptu mic (`en-IN`, `hi-IN`, and 5 more Indian languages) with full typed fallback, live WPM/filler scoring, speech insights, personal Stage Ladder, and Gemini Flash-Lite coaching (with instant deterministic rules fallback).
3. **Verifiable practice certificate (`/verify`) & WhatsApp-ready share cards (`/s/:token`)** — generate a printable A4 practice record with HMAC verification + LinkedIn Add-to-Profile, and 1200×630 PNG cards rendered for WhatsApp/Open Graph previews.
4. **Sheet-driven CMS & zero-infra enquiry inbox** — update live competitions, announcements, and events from a published Google Sheet (`/api/content`), capture Campus Chapter & Project Brief leads via webhook (`/api/enquiry`) with guaranteed prefilled `wa.me` fallback, and inspect live health at `/ops.html`.
5. **Built for Bharat & 4G phones** — installable offline PWA service worker, one-tap **Data-saver Lite mode**, natural **English / हिन्दी (`EN | हिं`)** UI toggle, persistent **Reading & Comfort panel (`Aa`)** (text scale, high contrast, reduced motion, readable spacing), `⌘K` instant search, and a **60-second guided tour**.
6. **Zero fluff, ship-ready editorial craft** — self-hosted Latin-subset fonts, strict Content Security Policy (zero inline scripts/styles), 0 fake testimonials, and every CTA wired to InteractUp's real WhatsApp, Unstop, and Google Form destinations.

---

## Measured Impact (`interactup.in` vs Redesign)

Measured on live URLs with **Lighthouse Mobile** (`15 Dec 2026`):

| Metric                       | Legacy `interactup.in` | Redesign (`interactup-woad.vercel.app`) | Improvement      |
| ---------------------------- | ---------------------: | --------------------------------------: | ---------------- |
| **Lighthouse Performance**   |                     36 |                       **87–95** (21:05) | **+51–59 pts**   |
| **Largest Contentful Paint** |                 19.1 s |                               **1.2 s** | **15.9× faster** |
| **Total Page Weight**        |                 9.6 MB |                              **266 KB** | **36× lighter**  |
| **Accessibility**            |                     97 |                                 **100** | **WCAG 2.2 AA**  |
| **Best Practices**           |                     96 |                                 **100** | **Strict CSP**   |

---

## Deploy in 5 Minutes (Zero Required Env Vars)

Every workflow works out of the box with **zero environment variables**. Add any optional variable below in **Vercel → Project Settings → Environment Variables** to unlock live integrations:

```bash
git clone <repo-url> && cd interactup
npm install
npm run dev          # Local Vite dev server with /api/* middleware
```

| Environment Variable    | Required? | What It Enables                                                         | Automatic Fallback When Unset                                            |
| ----------------------- | --------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `GEMINI_API_KEY`        | Optional  | Gemini 2.5 Flash speaking coach in `POST /api/coach` (8 s timeout)      | Deterministic rules coach (`source: "rules"`, labelled _Quick feedback_) |
| `ENQUIRY_WEBHOOK_URL`   | Optional  | Google Apps Script Web App logging Campus & Partner leads to Sheets     | Guaranteed prefilled `wa.me/918383848516` handoff link                   |
| `CONTENT_SHEET_CSV_URL` | Optional  | Live competitions, announcements & events from a published Google Sheet | Bundled verified content from `src/content/` (`source: "bundled"`)       |
| `CERT_SECRET`           | Optional  | HMAC-SHA256 signing for `/api/cert` & `/verify?c=...` certificates      | Unsigned honest _Practice record_ badge (name never stored server-side)  |

See [docs/DEPLOY.md](docs/DEPLOY.md) and [docs/OPERATIONS.md](docs/OPERATIONS.md) for the 15-line Google Sheets Apps Script and CSV publish walkthrough.

---

## Architecture

```mermaid
flowchart TB
  Browser["React 19 SPA (InteractUp Editorial · PWA SW · LazyFeature)"]
  Browser -->|"POST /api/coach"| Coach["api/coach.ts<br/>Zod · 8 KB cap · rate limit"]
  Browser -->|"POST /api/enquiry"| Enquiry["api/enquiry.ts<br/>Zod · honeypot · rate limit"]
  Browser -->|"GET /api/content"| Content["api/content.ts<br/>5m edge cache"]
  Browser -->|"POST /api/cert · GET /verify"| Cert["api/cert.ts & api/verify.ts<br/>Stateless HMAC A4 record"]
  Browser -->|"GET /s/:token · /api/card.png"| Share["api/share.ts & api/card.png.ts<br/>OG preview + 1200×630 PNG"]
  Browser -->|"GET /api/events.ics · /api/health"| Ops["api/events.ics.ts & api/health.ts<br/>RFC 5545 + boolean status"]

  Coach -->|GEMINI_API_KEY| Gemini["Gemini 2.5 Flash"]
  Coach -->|Fallback| Rules["Deterministic Rules Coach"]
  Enquiry -->|ENQUIRY_WEBHOOK_URL| SheetIn["Google Sheet Inbox"]
  Enquiry -->|Always| WA["Prefilled wa.me Link"]
  Content -->|CONTENT_SHEET_CSV_URL| SheetOut["Published Google Sheet CSV"]
  Content -->|Fallback| Bundled["Bundled src/content/"]
```

---

## Tests & Quality Gates

| Gate                      | Command                 | What It Verifies                                                                                                               |
| ------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Unit & Integration**    | `npm run test:coverage` | 49 Vitest files / 174 tests across core speech scoring, circle matching, API endpoints, i18n, comfort, and UI flows            |
| **End-to-End & Red-Team** | `npm run e2e`           | Playwright journeys + WCAG 2.2 AA (`@axe-core/playwright`) + full red-team suite on Desktop (`1440×900`) & Pixel 7 (`412×915`) |
| **Static Analysis**       | `npm run lint`          | ESLint (`typescript-eslint` strict, `sonarjs`, `jsdoc`, DOM-XSS bans) + Prettier                                               |
| **Type Safety**           | `npm run typecheck`     | TypeScript strict mode (`tsc --noEmit`)                                                                                        |
| **Security & CSP**        | `vercel.json`           | `script-src 'self'`, `style-src 'self'`, `frame-ancestors 'none'`, HSTS preload, `nosniff`, per-IP API rate limiting           |

---

## Honest Tools & AI Disclosure

Full details live in [docs/AI-DISCLOSURE.md](docs/AI-DISCLOSURE.md):

- **Stack:** React 19, TypeScript, Vite 8, Motion, Zod v4, `@resvg/resvg-js`, self-hosted `@fontsource/*` fonts, and Vercel Functions.
- **AI Assistance:** Built with **Google Antigravity (Gemini)** for implementation, serverless APIs, testing, and performance optimization.
- **Runtime AI:** `POST /api/coach` optionally calls `gemini-2.5-flash` via `@google/genai` (server-side only, 8 s timeout, prompt-injection delimiters, Zod output validation) and falls back cleanly to deterministic rule-based coaching (`Quick feedback`) whenever no key is configured.
- **Content Provenance:** Every number, programme, Unstop competition, form URL, and photograph in `public/moments/` comes directly from [www.interactup.in](https://www.interactup.in). The India outline uses the official Survey of India boundary.
