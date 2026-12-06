# Safe-skin

> Educational ingredient-label review for skincare products — a deterministic, privacy-first prototype.

[![CI](https://github.com/nazil561/Safe-skin/actions/workflows/ci.yml/badge.svg)](https://github.com/nazil561/Safe-skin/actions/workflows/ci.yml)
[![Live app](https://img.shields.io/badge/live-safeskin--five.vercel.app-blue)](https://safeskin-five.vercel.app)
[![Node](https://img.shields.io/badge/node-24.x-brightgreen)](https://nodejs.org)

Safe-skin lets a user review a skincare ingredient panel against a shared, versioned ruleset and receive **canonical rule IDs, categories, approved wording, and source status** — either in the browser or via a server-side PDF report.

---

## ⚠️ Disclaimer

This is an **educational label-text review prototype**. It does **not**:

- diagnose any condition,
- verify product composition, or
- replace professional or clinical advice.

Always consult a qualified professional before making decisions based on a product label.

---

## Overview

Safe-skin is a three-step label flow (capture, confirm, review) backed by a **single deterministic matcher** shared between the client and the server. The normal check uses the server after confirmation and consent. A network-failure fallback is limited to unchanged built-in synthetic samples; it is not a full offline app.

The clinical ruleset (`rules_v2.3.json`) is a **byte-for-byte copy of the clinical lead's shared master** and is not edited independently by developers.

### Highlights

- 🔍 **Deterministic matching** — one implementation (`lib/matcher.ts`) used by both the UI and the API.
- 🔒 **Privacy** — photos and raw OCR stay in the browser. Confirmed ingredient text and panel/prescription answers reach the server after consent. Drafts are kept in tab session storage; completed history is opt-in.
- 📄 **Server-generated PDF reports** — no-store PDFs with matched findings, approved sources/status, and app/rules versions.
- 🧪 **Verified against a reference implementation** — plus smoke and end-to-end coverage.
- 📴 **Offline sample preview** — unchanged synthetic examples can use the bundled matcher if the API cannot be reached. Offline previews cannot download PDFs or save server-matched history.

---

## Features

| Area | Description |
| --- | --- |
| Label flow | `/check` → `/check/prescribed` → `/check/result` |
| History | `/history` — opt-in, stored client-side |
| Skin profile | `/skin` |
| Evaluation | `/eval` — benchmark dashboard |
| OCR | Tesseract worker + English model fetched from jsDelivr on first use; the CDN receives **no** image or recognised text |
| Reports | Opt-in PDF download via `POST /api/report` |
| Health | `GET /api/health` for service and rules metadata |

---

## Tech stack

- **Runtime:** Node.js **24.x** with npm, matching package.json, CI and Vercel
- **Framework:** Next.js (App/API routes) — deployed on Vercel
- **Matching:** TypeScript (`lib/matcher.ts`), verified against a Python reference
- **OCR:** Tesseract.js 7.0.0 and tesseract.js-core 7.0.0, both Apache-2.0. Worker/core and English model assets load from jsDelivr; recognition runs locally.
- **Persistence:** none server-side — no database, no photo-upload endpoint, no cloud image storage

---

## Getting started

### Prerequisites

- Node.js **24.x**
- npm

### Install & run

```sh
npm ci
npm run dev
```

Open http://localhost:3000. No API key or database is required. For a production build:

```sh
npm run build
npm start
```

## Evaluation

The seven team-created synthetic labels in `lib/samples.ts` each have an expected colour tier. A case passes only when the returned tier matches that expectation. Current result: **6/7 (85.7%, rounded to 86%)**; the typo case raises its expected review flag. The triple-combination case expects red but returns amber because fluocinolone is absent from the approved v2.3 rules. This remains a disclosed failure. Developers have not changed the master to make the case pass.

These are development examples, not a held-out clinical dataset. The result does not measure clinical accuracy, OCR accuracy, allergy detection, product composition or safety.

A small time-cost measurement on 6 December 2026 sent the seven labels to the live API three times (21 requests). Median round-trip time was **0.2824 seconds/check**, range **0.2602–0.4274 seconds/check**. This includes network transfer and JSON parsing, and excludes OCR, human review and PDF creation. It is a single-client observation, not a latency guarantee or evidence of clinical time saved. Raw results: [evaluation evidence](submission/evidence/evaluation-2026-12-06.json).

```sh
npm test
npm run lint
npm run build
npm run test:smoke
npx playwright install chromium
npm run test:e2e
node --experimental-strip-types scripts/evaluate-submission.mts
```

The evaluation command prints expected/actual tiers and a fresh API time-cost sample. Network timings vary. To check an existing site with browser tests, set `SAFESKIN_TEST_URL` as described in [deployment.md](docs/deployment.md).

## AI tools and attribution

OpenCode assisted backend implementation, integration, testing, deployment and review. The team also disclosed Eidon for code assistance and Claude (Anthropic) for drafting the script/project description. Each contributor should confirm their own tool attribution before final submission. There is **no runtime LLM or generative medical-advice service** in the app; OCR uses Tesseract and matching is deterministic.

- [Tesseract.js](https://github.com/naptha/tesseract.js), 7.0.0: Apache-2.0. [Tesseract.js core](https://github.com/naptha/tesseract.js-core), 7.0.0: Apache-2.0.
- English trained data: `@tesseract.js-data/eng`, `4.0.0_best_int`, fetched by Tesseract's default worker; the upstream [trained-data licence](https://github.com/naptha/tessdata/blob/gh-pages/LICENSE) is Apache-2.0.
- Rules: the clinical lead's unchanged `data/rules_v2.3.json`, based on the team's PS 3228-2017 copy and the DRAP alert identified in the rules. Individual source-status fields are preserved; source status is not clinical validation.
- Data: seven team-created synthetic label strings, with no patient dataset. The Python reference and generated comparison fixtures are in `tests/reference/` and `tests/fixtures/`.
- Other dependencies and their exact versions are recorded in `package-lock.json`. SafeSkin's own source licence is [MIT](LICENSE); that does not replace dependency licences.

## Release and limitations

Live app: https://safeskin-five.vercel.app. Repository: https://github.com/nazil561/Safe-skin.

Photos are not uploaded. Application handlers do not save or log submitted text; hosting access-log policies need separate review. The optional skin profile does not personalise the matcher or screen for allergies. Real-phone OCR/PDF acceptance, clinical validation, full offline reload and the guided photo timeline remain unverified or unimplemented as recorded in [the handoff](docs/team-handoff.md).

See [API contract](docs/api.md), [deployment checks](docs/deployment.md), [member handoffs](docs/team-handoff.md), and [submission review](submission/REVIEW-2026-12-06.md).
