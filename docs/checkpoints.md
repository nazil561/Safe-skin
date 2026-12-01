# SafeSkin backend checkpoints

Work branch: `backend/checkpoint-01-matcher-api`. Base: `84e99bb` on `main`.

## 0 — Inspect and establish the baseline

- Complete: inspect all application routes, the clinical JSON, supplied Python reference, user stories, work plan, evaluation report and current clinical-package requirements.
- Complete: clean checkout, dependencies installed, existing lint and production build pass.
- Complete: save a frontend-only team update in `docs/frontend-review.md`.
- Finding: the current UI calls `lib/rules.ts`, a hard-coded browser matcher; no server API or report export exists in the reviewed base.
- Existing dependency issue: `npm audit` reports critical advisory GHSA-ghv9-86vm-4v8m for `cross-spawn@7.0.6`, reached through development-only ESLint. Track a targeted tooling fix before final handoff; no automatic dependency-wide fix applied.

## 1 — Shared-rules matcher and API

Status: complete (local checkpoint).

Deliverables: unchanged `rules_v2.3.json`, deterministic TypeScript matcher, the agreed check request/response shape, strict bounded request validation, health endpoint, reference-conformance and endpoint tests, API documentation.

Acceptance: supplied Python unit cases pass; TypeScript agrees with the Python reference on unit cases and expanded aliases/contexts; invalid inputs are rejected; lint and production build pass; built HTTP endpoints are smoke-tested.

Verified results:

- Original Python reference: 26/26 unit cases pass against the copied master.
- Node tests: 366/366 pass, including 347 independent Python-reference comparison cases and API/input/privacy checks.
- Actual production server: 20/20 HTTP smoke checks pass, covering check/health endpoints, error statuses, fuzzy and prescribed paths, and the seven existing page routes.
- `npm run lint`, `npm run build`, and `git diff --check` pass.
- The rules file retains original SHA-256 `0df8805b4cf64120a797db357cff26ed82cb9cb1d2b29a6ea4c3d3560b140df1`.
- Existing frontend screens remain on their original matcher until checkpoint 3; do not describe the end-to-end integration or report export as done.

Implementation note: this Next.js project enables Cache Components; use its default Node runtime and omit a route-level `runtime` export, per the installed framework guide. No project-wide configuration was changed to accommodate the API.

## 2 — Report export

Status: pending.

Deliverables: PDF export with date, app/rules versions, confirmed ingredient text, prescription answer, flags, sources and verification status, limitations and disclaimer. Generate findings from the authoritative rules, not client-supplied warning text. Cover PDF validity and required fields with tests.

## 3 — Integrate the existing frontend

Status: pending.

Deliverables: connect the confirmed-text flow to the shared matcher/API and export, preserve Back navigation state, prevent direct result-route bypass, retain raw OCR separately, disclose server-bound confirmed text, keep photo data local, use approved result copy, and preserve a bundled offline sample path.

Consent, guided photos and any other frontend gaps are tracked separately in `frontend-review.md`; do not imply those features exist merely because endpoints work.

## 4 — Demo and team handoff

Status: pending.

Deliverables: real-phone flow check, verified export, honest sample evaluation, fix remaining integration failures and tooling advisory, document deferred items, and prepare the reviewable branch for the team. No clinical validation is implied. No annotated image CSV or actual held-out images were present in the eight downloaded attachments; do not invent evaluation measurements.

## Rules and project boundaries

- The JSON governs if the older Word document or current frontend copy differs. Preserve its bytes and version. Send proposed clinical changes to the clinical lead.
- This backend implements label-text matching, not a medical diagnosis or a product-composition measurement.
- Keep OCR on-device and photos local as specified. No accounts, cloud photo storage, or database are needed for the agreed initial flow.
- API callers must submit only the ingredient-panel text after the user explicitly confirms it. An API field name alone cannot prove a human confirmation occurred.
- Keep checkpoints in local commits. Do not change the team's remote default branch as part of this checkpoint.
