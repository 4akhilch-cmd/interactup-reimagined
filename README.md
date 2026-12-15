# InteractUp — Paper + Poster Redesign

> **"Step into the Spotlight"** — a fast, tactile editorial redesign of [interactup.in](https://www.interactup.in) built for students, colleges, companies, and founders across India.

**Live URL:** https://interactup-woad.vercel.app

| Mobile Hero (v7)                               | Desktop Hero (v7)                                |
| ---------------------------------------------- | ------------------------------------------------ |
| ![Mobile hero](docs/shots/v7/stage-mobile.png) | ![Desktop hero](docs/shots/v7/stage-desktop.png) |

---

## Why Paper + Poster?

The original InteractUp site weighed ~15 MB and threw a runtime script error on initial load. Instead of another dark-mode "AI startup" template with neon glows, we designed a **Paper + Poster** editorial print system: warm cream paper (`#f3eee4`), crisp ink borders, three deep forest-green poster bands (`#0f3b2c`) for the signature moments (Stats, Speak Booth, Join), vermilion action accents (`#e0480f`), and Anton + Instrument Serif + Inter Tight typography. It feels like a high-craft Indian campus journal — calm to read, unmistakable in a crowded feed, and fast on 4G phones.

## Four Audiences, Four Real Workflows

| Audience                | What changes when selected (`?for=`)                                                         | Signature Interactive Feature                                                                                                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Student**             | Highlights Speak Booth, Programme Explorer, Find Your Circle, and Unstop Competitions first. | **The Speak Booth (`#booth`)** — 30-second impromptu mic (`en-IN` Web Speech API) or typed mode, live WPM/filler scoring, `/api/coach` AI/rules feedback, and `/api/card` shareable 1200×630 SVG score card. |
| **College**             | Brings Campus Chapters & institution onboarding straight to the top.                         | **7-Step Campus Stepper + Campus Enquiry (`#colleges`)** — interactive benefit stepper plus `POST /api/enquiry` inbox with guaranteed WhatsApp fallback.                                                     |
| **Company**             | Moves pan-India execution tracks and project scoping to the top.                             | **Project Brief Builder (`#companies`)** — track carousel ("Scope a project" pre-selects the form), Zod-validated brief, `/api/enquiry` submission, and prefilled `wa.me` deep link.                         |
| **Founder & Community** | Surfaces Founders Journey, Funding Arena, Blueprint Syndicate, and Unstop tracks.            | **Find Your Circle Quiz (`#circle`) & Programme Explorer (`#programmes`)** — 3-question deterministic matcher across all 13 programmes plus track/audience filtering.                                        |

## Backend Architecture (Works with Zero Env Vars)

```mermaid
flowchart LR
  UI["React 19 SPA (Paper + Poster)"] -->|POST /api/coach| Coach["api/coach.ts<br/>Zod + 8s timeout + rate limit"]
  Coach -->|GEMINI_API_KEY set| Gemini["Gemini 2.5 Flash (v1beta)"]
  Coach -->|No key / timeout / error| Rules["Deterministic Rules Fallback"]

  UI -->|POST /api/enquiry| Enquiry["api/enquiry.ts<br/>Zod + honeypot + rate limit"]
  Enquiry -->|ENQUIRY_WEBHOOK_URL set| Sheet["Google Sheet Apps Script Inbox"]
  Enquiry -->|Always returned| WA["Prefilled wa.me Deep Link"]

  UI -->|GET /api/card| Card["api/card.ts<br/>1200x630 Paper + Poster SVG"]
  UI -->|GET /api/events.ics| ICS["api/events.ics.ts<br/>RFC 5545 Calendar Feed"]
  UI -->|GET /api/health| Health["api/health.ts"]
```

## Quick Start

```bash
npm install
npm run dev        # Vite dev server with local /api/* middleware
npm run check      # lint + dupes + typecheck + test:coverage (95%+) + build + e2e
```

## Documentation & Submission Artifacts

- [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md) — Full design system table, architecture, measured Lighthouse/a11y results, deployment guide, and honest limits.
- [docs/DEPLOY.md](docs/DEPLOY.md) — Step-by-step guide to deploy on Vercel with optional `GEMINI_API_KEY` and Google Sheets `ENQUIRY_WEBHOOK_URL`.
- [docs/VIDEO-SCRIPT.md](docs/VIDEO-SCRIPT.md) — 2:45 9-beat walkthrough script matching the recorded Pixel 7 and desktop videos.
- [docs/AI-DISCLOSURE.md](docs/AI-DISCLOSURE.md) — Full disclosure of AI tools, runtime Gemini usage, and InteractUp content provenance.
