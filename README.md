# Safe-skin

Educational label-text review prototype. It does not diagnose, verify product composition, or replace professional advice.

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
```

## Backend checkpoint 1

- `POST /api/check`: accepts the team's confirmed ingredient-panel contract and returns canonical rule IDs, categories, approved wording, sources/status, and rules version.
- `GET /api/health`: service and rules metadata.
- `data/rules_v2.3.json`: byte-for-byte copy of the clinical lead's shared master; developers must not edit its content independently.
- `lib/matcher.ts`: shared deterministic implementation, verified against the supplied Python reference. It can also be bundled for an offline demo.

The existing frontend still uses its original browser matcher at this checkpoint. API integration and PDF export are subsequent checkpoints, not completed features. No database, photo-upload endpoint, or cloud image storage has been added.

`test:smoke` requires a completed production build. It starts a temporary loopback-only server, checks the API and existing page routes, and stops that server automatically.

See [API contract](docs/api.md), [checkpoint status](docs/checkpoints.md), and [frontend-only team review](docs/frontend-review.md).
