# Frontend review for the team

Reviewed `main` at `84e99bb` against the Team Work Plan, User Stories, and Clinical & Regulatory Research Package v3.1. This is a source review; a physical-phone walkthrough and offline test have not yet been performed. Lint and production build pass on the untouched checkout.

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
