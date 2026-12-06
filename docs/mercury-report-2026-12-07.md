# Mercury report investigation — 7 December 2026

Noor reports a phone result with GREEN-001, but the supplied screenshots do not include the confirmed ingredient text or API payload. The report is not dismissed; its exact cause cannot be established from those screenshots alone. No product-composition claim can be inferred from a text-matching result.

## Reproduced checks

The production API and local matcher both return red for `Mercury`, `MERCURY`, `Hg`, `Ammoniated mercury`, `Mercuric chloride`, `Mercurous chloride`, and `Aqua, Mercury, Glycerin`. `Aqua, Glycerin` returns GREEN-001. The live browser Mercury cream sample, with confirmation, consent and prescription answer No, displays the Mercury finding. No real mercury-containing product is required for this synthetic test.

The configured matcher also matches `mercury-free` if it is submitted as ingredient text. This is another reason to submit only the ingredient panel and not marketing copy. No claim-stripping or clinical-rule changes were made during this investigation.

## Result-screen improvement and regression coverage

Added the exact confirmed text used for matching, panel/prescription context and an edit-label action to the result screen. The no-match explanation now directs users to compare that text with the panel. Raw OCR and photos remain local and are not added to the request or server logs.

Browser regressions exercise the Mercury cream sample for all three prescription answers, including the real request payload and red response, and a manual no-flags label edited to mercury. The second test asserts confirmation resets and that the stale green result is replaced. All four regression journeys passed on the production build at desktop and 390px phone viewport sizes. Lint, the existing 371 unit/API tests and the production build passed. The live browser and API checks above were against the existing public deployment; deployment of the display improvement is recorded separately after verification.

Added reproducible synthetic mercury test instructions to the Devpost project story. The submitted video and benchmark disclosure were retained. This is not a claim that Noor's exact unseen input has been reproduced or that every real mercury-containing product can be identified from its label.

Ask Noor to retry Mercury cream, confirm the synthetic example and consent, choose No, and send the result including Text used for this result. If her real-product result still differs, request the exact confirmed ingredient text and panel/prescription answers. A product photo is optional and should exclude personal details. A laboratory finding or an ingredient not declared in the submitted text is outside this matcher.

The separate fluocinolone rule-coverage review remains pending clinical-rule-owner approval. The v2.3 master and the historical 6/7 benchmark remain unchanged. The previously submitted entry was not silently changed by this investigation.
