# Review of Noor's project-page draft

Reviewed 2026-12-06: [DOCX attached to issue #1](https://github.com/user-attachments/files/35879154/Safe-skin_Project_Page.docx), downloaded and extracted with Python `zipfile`/XML under `C:\Users\ATEC\AppData\Local\Temp\opencode`. Deployment and event requirements were not verified.

## Supported claims

- Educational, deterministic matching, human confirmation, prescription context, source status and server PDF export match [README.md](../README.md#L25), [api.md](api.md#L18) and the [current frontend review](frontend-review.md#L5). That review's historical baseline is not current missing-feature evidence.
- Photos/OCR remain in-browser; matching/report requests contain confirmed ingredient text and panel/prescription answers. Review history is optional and local; no database/cloud photo storage is implemented ([README.md](../README.md#L30), [api.md](api.md#L22)).
- Seven synthetic samples exist. Clinical validation, phone/OCR acceptance and controlled offline testing remain unverified; guided timeline/full offline support are unimplemented ([samples](../lib/samples.ts#L3), [frontend review](frontend-review.md#L7), [checkpoints](checkpoints.md#L48)).

## Exact corrections and completions

1. **Evaluation:** Read-only execution of all seven cases through `matchIngredients`/`topClass`, using [the benchmark's scoring](../app/eval/page.tsx#L12), returned **6/7 expected colour tiers; 1/1 expected review flag**. [Triple combo](../lib/samples.ts#L19) expects RED but returns `AMBER_NOT_PERMITTED_COSMETIC`: hydroquinone (`CAUT-001`) and tretinoin (`CAUT-002`) match; fluocinolone does not. Resolve the sample expectation/approved rule scope with the team and clinical lead without independently editing the JSON. Replace the placeholder with: “Six of seven synthetic cases match their expected colour tier; the typo case raises its expected review flag. The triple-combination expectation remains unresolved. This checks fixed-sample behaviour, not OCR accuracy or clinical validity.” Do not claim 7/7 or 100% accuracy.

2. **Automated-check figures:** The 371 Node tests, 23/23 HTTP checks, lint/build, PDF parsing and zero-vulnerability audit are recorded **local checkpoint 2** results ([evidence](checkpoints.md#L38)), not fresh merged/deployed-build verification. Use: “At the recorded local backend checkpoint, 371 Node tests and 23 HTTP smoke checks passed, alongside lint, build and PDF parsing; the dependency audit reported zero vulnerabilities.” Refresh figures from final QA. The audit is not a general security guarantee.

3. **Replace “Nothing is saved unless they ask”:** [Draft text/OCR and answers are retained automatically](../lib/check-session.ts#L63). Use: “In-progress text and answers remain in tab session storage; saved review history is optional and local. After acknowledgement, confirmed ingredient text and panel/prescription answers go to our server for matching/PDF generation. Application handlers do not save or log request contents; hosting logs need separate review.” Evidence: [api.md](api.md#L48), [report endpoint](api.md#L88).

4. **Replace the ambiguous OCR sentence:** “Tesseract.js processes photos in-browser. Worker/core and English model assets download from jsDelivr; those asset hosts do not receive photos or recognized text. First-use OCR needs network access unless assets are cached.” The local worker does process the photo. Evidence: [api.md](api.md#L92) and installed Tesseract.js defaults. Sample-only offline fallback cannot export PDFs or save server-matched results ([checkpoints](checkpoints.md#L44)).

5. **Scope, including the allergy motivation:** Add: “Safe-skin is not a personalized allergy checker or safety guarantee. It cannot detect undeclared ingredients or measure concentrations; green means no restricted ingredient matched the current list.” Evidence: [master disclaimer/categories](../data/rules_v2.3.json#L24). Describe benefits as intended, not measured. Source status does not establish clinical validation or app regulatory approval.

6. **Fill placeholders:** Repository: `https://github.com/nazil561/Safe-skin`; add reviewed video/deployed-app links after verification. Tools: Next.js, React, TypeScript, Tailwind CSS, Tesseract.js 7.0.0 (Apache-2.0), deterministic TypeScript matcher, Next.js API routes and GitHub ([package.json](../package.json#L13); installed Tesseract.js package/license). Data: “Seven team-created synthetic label strings; not a patient dataset.” Rules: “Clinical lead's shared `data/rules_v2.3.json`, v2.3, Pakistan jurisdiction; a student-prototype draft requiring clinical review.” Attribute PS 3228-2017 (team-held PDF) and [DRAP Rapid Alert No. I/S/01-26-128](https://www.dra.gov.pk/?p=78549); some individual sources remain `to_verify` ([metadata](../data/rules_v2.3.json#L2), [provenance](api.md#L46)). Confirm actual AI writing/coding tools and roles with the team; keep Claude attribution only if accurate.

7. **Remove “the video must be at least 60 seconds”:** Use “[Add reviewed demo video link; confirm required duration and format with the team].” [Issue #1](https://github.com/nazil561/Safe-skin/issues/1) leaves these unresolved. Event format, deadline and official submission requirements remain unverified.

## Message for Noor

Noor, please apply these wording fixes and credits, then prepare a short script and slide outline showing a labelled sample, text confirmation, prescription answer, sources, PDF and optional save/delete. Get Mohammed's phone/OCR/PDF and offline-check notes, and record the team's timeline/full-offline defer decision. After final deployment checks and resolution or disclosure of the benchmark mismatch, record the demo and fill the links. Confirm presentation timing/format with the team and send the finished package to the owner before public upload/submission, as issue #1 requests.

Review boundary: only this Markdown file was added. No full test/build/audit run, clinical-content edit, external comment, submission or commit was made. The master SHA-256 checked during review matches the recorded original: `0df8805b4cf64120a797db357cff26ed82cb9cb1d2b29a6ea4c3d3560b140df1`.
