# Frontend review for the team

## Current integration checkpoint — 2026-12-04

The Safe-skin branch now connects the three-step browser flow to the shared rules API and report endpoint. The result screen shows the rule version, match type, source status and approved matcher wording; it offers PDF download and optional local-history save. Draft text and prescription choice survive Back navigation, direct result routes are guarded, confirmation is invalidated on edits, raw OCR is kept separately, and the privacy acknowledgement is required before the server request.

Verified in the current session: the workflow was exercised in the browser from synthetic sample through server result; Back navigation retained the answer; changing samples cleared confirmation; and the downloaded PDF parsed successfully. `npm test`, lint, and production build were also run. A physical-phone walkthrough, real-label photo OCR rehearsal, and controlled offline test remain unverified. Do not treat synthetic samples or the seven-case benchmark as clinical validation.

### Remaining team checks

- Mohammed: verify the flow at phone size on a real device; exercise one benign and one flagged label photo; confirm OCR/text and panel edits clear label confirmation, Back preserves the selected prescription answer, and offline fallback works only for unchanged synthetic examples.
- Noor: prepare the short demo/presentation and submission materials from the verified build; include the limitations, synthetic-sample labeling, local history choice, and OCR asset-network disclosure. Finalize after phone QA.
- GitHub tasks: [Noor's package issue](https://github.com/nazil561/Safe-skin/issues/1) is assigned. [Mohammed's acceptance issue](https://github.com/nazil561/Safe-skin/issues/2) is open but unassigned until his GitHub handle is confirmed.
- The app fetches Tesseract worker/core and English model assets from jsDelivr on first OCR use. The image and recognized text remain in-browser and are not sent to that CDN. Self-hosting those assets and a full offline app shell are not implemented.
- Guided photo capture/timeline/comparison remains outside the current flow; the team should record an explicit defer/cut decision before submission.

## Baseline review (historical)

The notes below describe the original `main` checkout at `84e99bb`, not the current integration branch. They are retained to show what changed and must not be treated as current status.

## Compact Discord update (frontend only)

- Covered: responsive app layout, label-photo OCR, editable ingredient text with a confirmation checkbox, and Yes / No / Not sure prescription choices.
- Covered: colour-coded result cards with matched text and sources, device-local check history with deletion, a skin-profile screen, and a fixed-sample benchmark.
- Still needed for the core flow: first-use consent/privacy notice, Back navigation that preserves inputs, and confirmation resetting whenever the label/panel state changes.
- Still needed: a report-download control, visible source-verification status, and a review of displayed guidance/alternatives against the approved clinical copy.
- Guided skin-photo capture/timeline/comparison and a complete "delete all my data" action are absent; implement them or explicitly record the reduced demo scope. The work plan allows photo comparison and the interactive urgent-symptom alert to be cut first.
- Before calling the frontend complete: clearly mark synthetic examples as simulated and verify the core flow on a real phone, including offline-demo behaviour. Lint/build already pass.

## Evidence in the reviewed checkout

| Finding | Location |
| --- | --- |
| Label upload, Tesseract OCR, editing, confirmation | `app/check/page.tsx:43-71,108-162` |
| Raw OCR is whitespace-normalised before display; original output is not retained | `app/check/page.tsx:55-57` |
| Panel checkbox does not reset confirmation | `app/check/page.tsx:151` |
| Label state starts empty on mount; prescription choice starts at No | `app/check/page.tsx:28-30`, `app/check/prescribed/page.tsx:17` |
| Result cards, sources and uncertainty labels; unapproved alternative copy also rendered | `components/FlagCard.tsx`, `lib/rules.ts:48-86` |
| Result actions have no report/export button | `app/check/result/page.tsx:132-144` |
| Local check history and individual/all-check deletion | `app/history/page.tsx`, `lib/client-store.ts:105-132` |
| Clear history leaves the skin profile and session data intact | `lib/client-store.ts:128-146` |
| Skin screen is a profile, not a photo timeline | `app/skin/page.tsx` |
| Samples and benchmark are present; no offline application shell verified | `app/check/page.tsx:90-101`, `app/eval/page.tsx` |
| No first-use consent or interactive symptom gate found | `app/`, `components/` source review |

These notes describe the original teammate checkout, not later backend checkpoint changes. No message has been posted to Discord.
