## Inspiration

Skincare ingredient lists can be difficult to understand. Our aim is to help people review the declared label text and see which entries match a small, curated rule set. SafeSkin is an educational prototype for label review, not a personalised allergy checker or a medical decision system.

## What it does

Users type the ingredient panel or use photo OCR in their browser. They check and correct the text, confirm whether the panel is readable, agree to send the confirmed text, and choose Yes, No or Not sure for prescription context. SafeSkin then shows rule matches, match type, source status and limitations. Users can request a PDF or choose to save the completed review in their browser. A no-match result is not a safety guarantee.

The app also includes seven clearly labelled synthetic examples, a local interactive preview, an optional skin-profile screen and an evaluation page. The skin profile is not used to personalise matching or provide allergy advice.

## How we built it

The frontend uses Next.js 16.4.6, React 19.3.0, TypeScript and Tailwind CSS. Next.js route handlers run on Node.js 24.x and serve POST /api/check, POST /api/report and GET /api/health. The same deterministic TypeScript matcher is used by the API and bundled sample preview. The PDF is generated on the server from the approved rules, rather than accepting client-supplied warning text. The app is hosted on Vercel and needs no API key or database to run.

Tesseract.js 7.0.0 performs OCR locally. The worker processes the image on the device; jsDelivr supplies the worker/core and English trained-data assets and does not receive the image or recognised text. There is no runtime LLM in the app.

## Evaluation

**Reference and metric:** Each of the seven team-created synthetic labels has an expected red, amber or green tier in lib/samples.ts. A case passes only if the output tier matches that expectation. The current result is **6/7 expected tiers, or 85.7% (rounded to 86%)**. The typo example also raises its expected review flag. These are development examples, not an independent held-out clinical dataset. The benchmark does not measure clinical accuracy, OCR accuracy, allergy detection or product safety.

**Known failure:** Triple combo expects red but returns amber. Hydroquinone and tretinoin match, but fluocinolone is absent from the approved v2.3 rules. We display this failure and leave the master unchanged pending clinical-lead review.

**Measured time cost:** On 6 December 2026, a single client sent the seven labels to the public check API three times, for 21 requests. Median round-trip time was **0.2824 seconds per check**, with a range of **0.2602 to 0.4274 seconds**. This includes the request, network transfer, response and JSON parsing. It excludes photo OCR, human correction and PDF creation. It is a small runtime-cost observation, not a clinical time-saving claim or a latency guarantee.

**Reproduce it:** Clone the public repository, use Node.js 24.x, run npm ci, then node --experimental-strip-types scripts/evaluate-submission.mts. The script prints the expected/actual tiers and a fresh time-cost sample. Raw dated observations are in submission/evidence/evaluation-2026-12-06.json. No random seed is used; inputs and expectations are fixed. Network timings will vary.

At the recorded release, 371 unit/API tests, 23 local HTTP smoke checks, eight desktop/mobile browser journeys and 15 public deployment checks passed. Browser-downloaded PDFs parsed successfully. These software checks do not establish clinical validity. The release audit reported no known dependency vulnerabilities at that time.

## Who benefits, and who could be harmed

People who want help reading an ingredient list may benefit from seeing the matched name, explanation and source together. A false negative, OCR error or incomplete label could give someone false reassurance. A false positive could worry them or lead them to change treatment. The app therefore requires text confirmation, identifies uncertain matches, explains its limited rule coverage and tells users not to change prescribed treatment based on a result. It cannot check undeclared ingredients, measure concentrations or replace a pharmacist or clinician.

## Privacy and limitations

Photos and raw OCR remain in the browser. In-progress text and answers are retained in tab session storage so Back navigation works. After acknowledgement, confirmed ingredient text and panel/prescription answers go to the stateless server. Application handlers do not store or log request contents; hosting access-log retention needs separate review. Completed history is optional and local, and delete-all clears the app's saved reviews, profile and current-tab draft.

First-use OCR downloads require a connection. Offline fallback is limited to unchanged synthetic examples and cannot export PDFs or save a server-matched record. Clinical validation, real-label OCR accuracy, a guided photo timeline and full offline reload are not established or implemented. The supplied phone recording demonstrates one flow; it is not systematic phone acceptance or OCR validation.

## AI tools

OpenCode assisted backend implementation, integration, testing, deployment and review. The team's draft also discloses Eidon for code assistance and Claude (Anthropic) for drafting the demo script and project description. Each contributor should confirm their own attribution before final submission. The application itself uses OCR and deterministic matching, not generative medical advice.

## What we learned and what comes next

Separating OCR, human confirmation and matching makes errors easier to inspect. Our next steps are clinical review of the rule coverage, systematic phone and real-label tests, an independent evaluation set, and a decision on full offline support and the photo timeline. Automatic Vercel deployments still need repository-owner permission for the GitHub integration.

## References and attribution

- Tesseract.js 7.0.0 and tesseract.js-core 7.0.0: **Apache-2.0**, not MIT. English trained data is the @tesseract.js-data/eng 4.0.0_best_int distribution used by the worker.
- Rules: the clinical lead's unchanged v2.3 student-prototype master. References include PS 3228-2017 (PSQCA, third revision, team-held copy) and DRAP Rapid Alert No. I/S/01-26-128. Individual source-status values are preserved and do not imply app approval or clinical validation.
- Data: seven team-created synthetic label strings. No patient dataset is used. The supplied Python reference and comparison fixtures are included in the repository.
- Exact dependency versions are in package-lock.json. SafeSkin's own repository licence is MIT; dependency licences remain separate.

Live app: https://safeskin-five.vercel.app

Public repository and run instructions: https://github.com/nazil561/Safe-skin

## Reproduce the mercury red-flag check

No real mercury-containing product is needed to test the red flag. Open the live app, choose Check a label, select the built-in Mercury cream synthetic sample (Aqua, Mercury, Glycerin), confirm the example and text-sharing consent, choose No for prescription context, then select Review matches. The live browser check returns the red Mercury finding, rule HG-001. The API also flags the configured mercury compounds and standalone Hg. A no-flags result means no configured rule matched the text submitted; it does not show whether a product contains an undeclared substance. Check OCR against the ingredient panel and correct missing or misread names before confirming.
