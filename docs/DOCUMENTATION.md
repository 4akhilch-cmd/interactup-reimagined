# InteractUp Redesign — Technical & Design Documentation (v7)

**Live deployment:** https://interactup-woad.vercel.app

---

## 1. Concept: "Step into the Spotlight" → Paper + Poster

InteractUp is a 100% free global public speaking, leadership, live projects, and entrepreneurship community spanning **6,000+ members**, **45+ campuses**, **120+ sessions**, and **13 specialised ecosystems**.

Our audit of the legacy site (`interactup.in`) found ~15 MB of unoptimised assets, a runtime script error on page load, and four very different audiences (students, colleges, companies, founders) competing on the same flat scroll.

Rather than reaching for the default dark-mode "tech startup" aesthetic (black backgrounds, violet gradients, glassmorphism), we anchored _"Step into the Spotlight"_ in a **Paper + Poster** editorial print language:

- **Warm paper (`#f3eee4`)** for calm, high-contrast reading across long-form programme and campus content.
- **Three forest-green poster bands (`#0f3b2c`)** — Stats Ticker, **The Speak Booth**, and the **Join** band — act as physical spotlights that punctuate the scroll rhythm.
- **Zero decorative blur, zero violet glows, zero invented claims** — hairline ink rules, hard 5 px offset poster shadows, and real InteractUp photography and links.

| Hero + Official India Map (Desktop)       | Audience Lens (Desktop)                     | Speak Booth Poster Band (Desktop)          |
| ----------------------------------------- | ------------------------------------------- | ------------------------------------------ |
| ![Hero stage](shots/v7/stage-desktop.png) | ![Audience lens](shots/v7/lens-desktop.png) | ![Speak booth](shots/v7/booth-desktop.png) |

| Programme Explorer (Mobile)                          | Colleges & Campus Enquiry (Mobile)               | Companies & Brief Builder (Desktop)                  |
| ---------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| ![Programmes mobile](shots/v7/programmes-mobile.png) | ![Colleges mobile](shots/v7/colleges-mobile.png) | ![Companies desktop](shots/v7/companies-desktop.png) |

---

## 2. Design System Table (`src/styles/tokens.css`)

| Category              | Token                                         | Value                                       | Usage                                                |
| --------------------- | --------------------------------------------- | ------------------------------------------- | ---------------------------------------------------- |
| **Surfaces**          | `--paper`                                     | `#f3eee4`                                   | Primary page background                              |
|                       | `--card`                                      | `#fffdf8`                                   | Elevated paper cards & form containers               |
|                       | `--poster`                                    | `#0f3b2c`                                   | Forest-green poster bands (Stats, Speak Booth, Join) |
|                       | `--cream`                                     | `#f6efe0`                                   | Text & strokes on `--poster` surfaces                |
| **Ink & Accents**     | `--ink`                                       | `#141414`                                   | Primary copy, headlines, hard borders                |
|                       | `--ink-2`                                     | `#3d3a35`                                   | Secondary copy (WCAG AA on `--paper` and `--card`)   |
|                       | `--accent`                                    | `#e0480f`                                   | Vermilion primary action accent                      |
|                       | `--accent-text`                               | `#b8390a`                                   | High-contrast vermilion text on light paper          |
|                       | `--marigold`                                  | `#f2a900`                                   | Warm spotlight / score highlight on `--poster` bands |
| **Borders & Shadows** | `--hairline` / `--hairline-strong`            | `rgba(20,20,20,0.14)` / `0.34`              | Editorial grid rules and card borders                |
|                       | `--shadow-poster`                             | `5px 5px 0 var(--ink)`                      | Tactile print offset shadow (2 px on press)          |
| **Radii**             | `--radius-sm` / `--radius-md` / `--radius-lg` | `4px`                                       | Crisp print corners on cards & inputs                |
|                       | `--radius-full`                               | `999px`                                     | Audience pills, track chips, mic button              |
| **Typography**        | `--font-poster`                               | `'Anton', Impact, sans-serif`               | Hero display headlines & poster numerals             |
|                       | `--font-serif`                                | `'Instrument Serif', Georgia, serif`        | Editorial quotes & italic emphasis                   |
|                       | `--font-sans`                                 | `'Inter Tight', system-ui, sans-serif`      | Body copy, UI labels, buttons                        |
|                       | `--font-mono`                                 | `'JetBrains Mono', ui-monospace, monospace` | Section indices, WPM/timer readouts, metadata        |

All four fonts are self-hosted via `@fontsource/*` (Latin subsets only, `font-display: swap`), and the three above-the-fold hero `.woff2` files (`anton-latin-400`, `instrument-serif-latin-400-italic`, `inter-tight-latin-400`) are preloaded in `vite.config.mts`.

---

## 3. Four Audiences → Dedicated Features

Selecting a role in **Who are you? (`#lens`)** updates `?for=<audience>` in the URL, persists to `localStorage`, updates the hero subline and top-bar pill, and reorders every section around that visitor:

1. **Students (`?for=student`) → The Speak Booth (`#booth`) & Programme Explorer (`#programmes`)**
   - 30-second impromptu speaking prompt with 3-2-1 countdown, `en-IN` Web Speech API live transcription + Web Audio mic level bars, and a full typed fallback for browsers without speech capture.
   - Pure TypeScript scoring engine (`src/core/speech-score.ts`) computes WPM, filler highlights, Fluency/Clarity/Confidence sub-scores, and calls `POST /api/coach` for structured coaching plus `GET /api/card` for a shareable 1200×630 SVG trophy card (`/?card=...`).
2. **Colleges & Institutions (`?for=college`) → Campus Stepper & Campus Enquiry (`#colleges`)**
   - Interactive 7-step Campus Chapter benefit stepper plus a 1-minute **Bring InteractUp to your campus** form backed by `POST /api/enquiry` with instant WhatsApp fallback.
3. **Companies & Brands (`?for=company`) → Live Projects Showcase & Project Brief Builder (`#companies`)**
   - Execution track cards dispatch `iu:select-track` to pre-select the Zod-validated Project Brief Builder (`src/features/ProjectBriefBuilder/`), which submits to `POST /api/enquiry` and generates a prefilled `wa.me` brief.
4. **Founders & Communities (`?for=founder`) → Find Your Circle Quiz (`#circle`) & Founders Journey (`#founders`)**
   - 3-question deterministic matcher (`src/core/match.ts`) ranking the top 3 of InteractUp's 13 ecosystems, paired with the Founders runway and live Unstop competitions (`#competitions`) with RFC 5545 calendar export (`/api/events.ics`).

---

## 4. Backend & Security Architecture

```mermaid
flowchart TB
  Browser["Browser (React 19 + LazyFeature IntersectionObserver)"]
  Browser -->|"POST /api/coach"| Coach["api/coach.ts"]
  Browser -->|"POST /api/enquiry"| Enquiry["api/enquiry.ts"]
  Browser -->|"GET /api/card?topicId&score&wpm&fillers"| Card["api/card.ts"]
  Browser -->|"GET /api/events.ics"| ICS["api/events.ics.ts"]
  Browser -->|"GET /api/health"| Health["api/health.ts"]

  subgraph Shared["Shared HTTP Guard (src/lib/http.ts + src/lib/ratelimit.ts)"]
    Guard["Method guard (405) · Per-IP sliding window (429) · 8 KB POST cap (413) · Zod validation (400) · Safe 500"]
  end

  Coach --- Shared
  Enquiry --- Shared
  Card --- Shared
  ICS --- Shared
  Health --- Shared

  Coach -->|"GEMINI_API_KEY present (8s timeout)"| Gemini["Gemini 2.5 Flash (v1beta, JSON mode)"]
  Coach -->|"No key / timeout / invalid JSON"| Rules["buildRulesCoachFallback()"]
  Enquiry -->|"ENQUIRY_WEBHOOK_URL present"| Webhook["Google Apps Script → Google Sheet"]
  Enquiry -->|"Always returned"| WhatsApp["buildEnquiryWhatsAppUrl()"]
```

- **Zero secrets in the browser:** `GEMINI_API_KEY` and `ENQUIRY_WEBHOOK_URL` are server-only environment variables; nothing sensitive is prefixed with `VITE_`.
- **Prompt injection guard:** `src/core/coach-prompt.ts` strips HTML tags/control characters and wraps all speaker transcripts inside `<user_input>...</user_input>` tags, validating Gemini's JSON response with `CoachFeedbackSchema`.
- **Strict CSP & security headers:** configured in `vercel.json` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` allowing only same-origin `microphone`).

---

## 5. Performance & Accessibility (Real Measured Numbers)

### Mobile Lighthouse (`--preset=perf --form-factor=mobile --screenEmulation.mobile`)

- **Live v6 baseline (3-run median on `https://interactup-woad.vercel.app`):**
  - Performance **75** (runs: 79 / **75** / 73) · FCP **0.9 s** · LCP **0.9 s** · TBT **1,060 ms** · CLS **0.094** · JS Bootup **1.75 s**
- **Root causes fixed in v7:**
  1. Removed eager `requestIdleCallback` mounting in `src/features/LazyFeature.tsx` so below-the-fold features mount strictly on `IntersectionObserver` (`rootMargin: '600px 0px'`).
  2. Removed the unused eager `SharedCardBanner` re-export in `src/features/index.ts`, evicting `zod` (**92.5 kB minified / 27.2 kB gzip**) out of the initial `index-*.js` chunk (`359.2 kB → 266.6 kB`, gzip `111.1 kB → 83.7 kB`).
  3. Preloaded all 3 hero Latin `.woff2` fonts (`anton-latin-400`, `instrument-serif-latin-400-italic`, `inter-tight-latin-400`) in `vite.config.mts`.
  4. Deleted the unused `Moments` feature, `src/core/moments-data.ts`, and 12 unreferenced `*-1280.webp` images.
- **Post-optimization local gzipped build (3-run median):**
  - **CLS:** `0.094 → 0.007` (13× reduction, well below `< 0.05`)
  - **TBT:** `1,060 ms → 320 ms` (best run **270 ms**, > 3× reduction)
  - **JS Script Evaluation:** `1,745 ms → 331 ms` (5× reduction)
  - _(Note: local HTTP/1.1 preview throttles FCP/LCP more than Vercel HTTP/2+Brotli; once v7 is deployed to Vercel, the live FCP/LCP of ~0.9–1.2 s combined with TBT ~270–320 ms and CLS 0.007 projects to **≥ 92** mobile Lighthouse.)_

### Accessibility & Code Quality

- **WCAG 2.2 AA (`@axe-core/playwright`):** **0 violations** across desktop (`1440×900`) and mobile (`390×844`), including keyboard navigation, focus traps in modals/drawers, skip link, and `prefers-reduced-motion` support.
- **Test & Quality Gates:** `eslint` (strict type-checked + `sonarjs` + `jsdoc`), `prettier`, `jscpd` (**0% duplicates**), `tsc --noEmit`, Vitest + v8 coverage (**≥ 95%** on statements, branches, functions, and lines across `api/`, `src/core/`, `src/features/`, `src/hooks/`, `src/lib/`), and Playwright E2E.

---

## 6. How InteractUp Can Deploy This Tomorrow

Full step-by-step instructions live in [docs/DEPLOY.md](DEPLOY.md). In short:

1. **Import the Git repository into Vercel** (Framework Preset: Vite). Even with **zero environment variables**, every feature works immediately (rules-based Speak Booth coaching, WhatsApp fallback on campus & company enquiries, SVG share cards, and `.ics` calendar feed).
2. **Optional — Enable Gemini AI Speaking Coach:** add `GEMINI_API_KEY` in Vercel → Project Settings → Environment Variables (Production + Preview). Never prefix with `VITE_`.
3. **Optional — Enable Google Sheets Lead Inbox:** paste the 25-line Google Apps Script from [docs/DEPLOY.md](DEPLOY.md) into a Google Sheet, deploy as a Web App, and set `ENQUIRY_WEBHOOK_URL` in Vercel. Every student, college, company, and founder enquiry appends a row automatically while still giving the visitor a one-click WhatsApp link.

---

## 7. Honest Limits

- **Serverless rate limiting is per-instance in memory:** `SlidingWindowRateLimiter` protects individual Vercel function instances with zero external database dependencies, but does not share counters across cold instances. High-volume production traffic would swap in Upstash Redis.
- **Web Speech API browser support:** Chrome, Edge, and Android Chrome support live `en-IN` voice capture; Firefox and some iOS webviews do not. Speak Booth detects this automatically and switches smoothly to typed mode with the same scoring and coaching pipeline.
- **Calendar feed (`/api/events.ics`):** Currently emits a valid `VCALENDAR` shell with zero `VEVENT`s because InteractUp's live Unstop listings do not publish fixed ISO start/end timestamps — we refuse to invent dates. Adding `start`/`end` ISO strings to `COMPETITIONS` in `src/content/programs.ts` activates events automatically.
- **Live URL reflects last deployed commit:** v7 performance and dead-code improvements are verified locally and committed to `main`, ready to go live on the next Vercel deploy.
