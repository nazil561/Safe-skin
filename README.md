# Safe-skin

Educational label-text review prototype. It does not diagnose, verify product composition, or replace professional advice.

**Live app:** https://safeskin-five.vercel.app · [CI checks](https://github.com/nazil561/Safe-skin/actions/workflows/ci.yml)

Release notes: [deployment and checks](docs/deployment.md), [merge decisions](docs/merge-review.md), and [short member handoffs](docs/team-handoff.md). The benchmark currently matches 6/7 expected synthetic tiers; the known triple-combination coverage gap is disclosed in the app and needs clinical-lead review.

## Local development

Use Node.js 22.18+ (checkpoint tested on Node 24) and npm:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Existing frontend routes are `/check`, `/check/prescribed`, `/check/result`, `/history`, `/skin`, and `/eval`.

```sh
npm test
npm run lint
npm run build
npm run test:smoke
npm run test:e2e
```

## Backend checkpoint 1

- `POST /api/check`: accepts the team's confirmed ingredient-panel contract and returns canonical rule IDs, categories, approved wording, sources/status, and rules version.
- `GET /api/health`: service and rules metadata.
- `data/rules_v2.3.json`: byte-for-byte copy of the clinical lead's shared master; developers must not edit its content independently.
- `lib/matcher.ts`: shared deterministic implementation, verified against the supplied Python reference. It can also be bundled for an offline demo.

The three-step label flow now uses the shared server matcher and PDF endpoint. Reports and history are opt-in; the image and OCR text stay in the browser. On first OCR use, Tesseract's worker and English model are fetched from jsDelivr, but the CDN does not receive the image or recognized text. No database, photo-upload endpoint, or cloud image storage has been added.

## Backend checkpoint 2 — PDF report endpoint

`POST /api/report` applies the same validated input contract, reruns the shared matcher on the server, and returns a no-store PDF with the confirmed label text, match findings, approved sources/status, app/rules versions, and limitations. The result screen now offers a PDF download after a server result; sample-only offline previews cannot be exported or saved as a verified result.

`test:smoke` requires a completed production build. It starts a temporary loopback-only server, checks the API and existing page routes, and stops that server automatically.

See [API contract](docs/api.md), [checkpoint status](docs/checkpoints.md), and [frontend-only team review](docs/frontend-review.md).
