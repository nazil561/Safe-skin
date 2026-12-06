# SafeSkin backend checkpoints

Work branch: `backend/checkpoint-01-matcher-api`. Base: `84e99bb` on `main`.

## Release reconciliation — 6 December 2026

The frontend commits through `7b95de8` are reconciled with backend integration `d4ff8a2`. Current evidence: 371 unit/API tests, lint, production build, 23 HTTP smoke checks, and eight browser journeys across 1440px/390px pass. Downloaded desktop/mobile PDFs parse with rules v2.3. The full npm audit is clear after targeted `cross-spawn@7.1.1` and `minimatch@11.0.10` updates. See [merge review](merge-review.md), [deployment](deployment.md), and [member handoffs](team-handoff.md).

The benchmark remains 6/7 expected tiers; the triple-combination failure is disclosed and requires clinical-lead review. Real-phone photos and clinical validation remain unverified. Earlier numbered checkpoint entries below are historical snapshots; later entries and release records supersede their pending integration statuses. The user's 6 December instruction authorizes merging the reconciled release and deploying it.

## 0 — Inspect and establish the baseline

- Complete: inspect all application routes, the clinical JSON, supplied Python reference, user stories, work plan, evaluation report and current clinical-package requirements.
- Complete: clean checkout, dependencies installed, existing lint and production build pass.
- Complete: save a frontend-only team update in `docs/frontend-review.md`.
- Finding: the current UI calls `lib/rules.ts`, a hard-coded browser matcher; no server API or report export exists in the reviewed base.
- Baseline dependency issue: `npm audit` reported critical advisory [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) for development-only `cross-spawn@7.0.6` through ESLint. Resolved at checkpoint 2 with a targeted `cross-spawn@7.1.0` override; no broad dependency update was applied.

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
- At checkpoint 1, existing frontend screens remained on their original browser matcher. Checkpoint 3 is still pending; the report endpoint below is not yet connected to the result screen.

Implementation note: this Next.js project enables Cache Components; use its default Node runtime and omit a route-level `runtime` export, per the installed framework guide. No project-wide configuration was changed to accommodate the API.

## 2 — Report export

Status: complete locally for the backend endpoint; result-screen download integration remains pending.

Completed: `POST /api/report` uses the shared strict request validation, runs the authoritative matcher on the server, and builds a no-store PDF with UTC date, app/rules versions, confirmed ingredient text, prescription answer, flags, approved wording, source status, limitations and disclaimer. Client-supplied findings are rejected. Reports paginate; characters outside the built-in Windows-1252 font are displayed as `[U+XXXX]` markers.

Verified locally: 371/371 Node tests pass, lint and production build pass, 23/23 production HTTP smoke checks pass, `npm audit --audit-level=high` reports zero vulnerabilities, and `pypdf` successfully parsed a generated report and confirmed expected content. A narrow npm override pins the vulnerable development-only `cross-spawn` dependency to patched 7.1.0. No clinical rules or wording were changed.

## 3 — Integrate the existing frontend

Status: complete locally for the browser flow; device-specific acceptance remains open.

The result flow now calls the shared matcher, validates the returned shape, and exposes a PDF download. Draft state survives Back navigation; result routes require confirmation, consent, and an explicit prescription answer; edits invalidate confirmation; OCR text is kept separate from confirmed text; history is opt-in; and delete-all removes saved reviews, profile fields and the in-progress tab draft. An offline fallback is limited to unchanged built-in synthetic examples and is explicitly labelled; it cannot create a PDF or a saved “server matched” history record.

The first-use notice discloses confirmed text transmission and the third-party OCR asset downloads. The shared matcher supplies displayed result wording and source status instead of the former separate alternatives copy. Real-device OCR quality and physical-phone layout were not verified. The audit retains one type-scale warning from compact labels in existing data-dense screens; see `design/DIRECTION.md`.

Guided photo capture/timeline/comparison and a verified offline application shell are not implemented. The team should decide whether to defer them explicitly before submission; the basic sample-only offline matcher is not a full offline experience.

## 4 — Demo and team handoff

Status: pending.

Deliverables: real-phone flow check, real label-photo OCR rehearsal, one controlled no-network sample check, verify the downloaded PDF on a phone, honest sample evaluation, document deferred features, then prepare the demo/submission package. Team issues: [Noor's demo/presentation/submission task](https://github.com/nazil561/Safe-skin/issues/1) is assigned to `nFatima-25`; [Mohammed's phone/OCR/offline acceptance task](https://github.com/nazil561/Safe-skin/issues/2) is unassigned until the team confirms his GitHub handle. Noor can begin planning now; final materials should follow phone QA. No clinical validation is implied. No annotated image CSV or actual held-out images were present in the eight downloaded attachments; do not invent evaluation measurements.

## Rules and project boundaries

- The JSON governs if the older Word document or current frontend copy differs. Preserve its bytes and version. Send proposed clinical changes to the clinical lead.
- This backend implements label-text matching, not a medical diagnosis or a product-composition measurement.
- Keep OCR on-device and photos local as specified. No accounts, cloud photo storage, or database are needed for the agreed initial flow.
- API callers must submit only the ingredient-panel text after the user explicitly confirms it. An API field name alone cannot prove a human confirmation occurred.
- Preserve checkpoint commits and merge the reconciled release through review. The 6 December release instruction authorizes updating main and deployment.
