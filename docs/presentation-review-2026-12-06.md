# SafeSkin presentation review — December 6, 2026

Reviewed the eight slides in [SafeSkin_Hackathon_Deck_Improved.pptx](https://github.com/user-attachments/files/35933781/SafeSkin_Hackathon_Deck_Improved.pptx), downloaded only to `C:\Users\ATEC\AppData\Local\Temp\opencode\SafeSkin_Hackathon_Deck_Improved.pptx`. Slide text was extracted with Python `zipfile` and XML parsing, in presentation order. SHA-256: `d4094f70938565c7a79e62a36f907843ee1dfca73c0a19f2712565cd167f591e`.

**Finding:** The deck is largely consistent with the current implementation. Three wording corrections and one benchmark-disclosure improvement remain. No PPTX changes were made.

## Slide-specific findings and minimal corrections

| Slide | Finding | Minimal correction |
| --- | --- | --- |
| **1 — Read the label. Review the match.** | None found. The educational limitation, device-local photos, opt-in saved history, rule version and live app address agree with the supplied project facts. “Confirmed text only” is shorthand; clarify the full payload on slide 3. | None required here. |
| **2 — Problem & architecture snapshot** | None found. Seven synthetic presets, browser OCR, zero photo uploads and the live domain are consistent with the repository. | None. |
| **3 — A transparent three-step flow** | **Correct the data-flow wording.** “Only confirmed ingredient text is submitted for matching” omits the panel-status and prescription fields. The flow also does not explicitly identify the consent gate or server-side matcher. | Replace that sentence with: **“After consent, confirmed ingredient text plus panel/prescription answers go to SafeSkin’s server for deterministic v2.3 matching.”** |
| **4 — Label input** | None found. The seven presets are synthetic, OCR processes photos in the browser, and jsDelivr supplies OCR assets. The slide does not claim full offline operation. | None. |
| **5 — Curated rule set v2.3** | None found. Mercury is presented as a text-to-rule match, and the green/no-match outcome is explicitly separated from a safety guarantee. | None. |
| **6 — Companion tools & local privacy** | **Recommended disclosure improvement, not a false success claim.** The benchmark caveat correctly rejects clinical validation, but omits the documented **6/7 expected synthetic tiers** and known triple-combination gap. Opt-in saved history is described correctly. | Replace the benchmark’s first sentence with: **“The fixed synthetic benchmark matches 6/7 expected tiers; the triple-combination case remains a known gap.”** Keep the existing clinical-validation caveat. |
| **7 — Ground rules & future scope** | **Qualify the server-storage promise.** “Matching requests are not stored on the server” is broader than the documented guarantee about application handlers; hosting access-log and retention policies have not been separately verified. Automatic draft storage is already disclosed, and offline capability is correctly placed on the roadmap. | Replace the data-handling bullet with: **“Application handlers do not save or log matching requests; hosting access-log retention requires separate review. Drafts are saved automatically in tab session storage.”** |
| **8 — Closing slide** | **Clarify the error disclaimer.** “AI responses may include mistakes” suggests generated responses, although the runtime uses OCR and deterministic rules without an LLM. This is an implication issue, not an explicit claim that an LLM is integrated. | Replace only that sentence with: **“OCR and rule matches may contain errors.”** Keep the professional-advice disclaimer. |

## Repository evidence

- [API contract](api.md), lines 17–22, 40, 48, 64 and 90–92: three-field request; v2.3; stateless application handling; separate hosting-log caveat; confirmation/consent boundary; browser OCR and first-use asset downloads.
- [Deployment](deployment.md), lines 3, 9, 23 and 27–31: live production URL; required Next.js server; privacy/network limitations; historical release checks; documented 6/7 synthetic-tier benchmark.
- [Samples](../lib/samples.ts), lines 3–21: seven synthetic presets and their expected tiers.
- [Project package](../package.json), lines 15–23, and [installed Tesseract.js package](../node_modules/tesseract.js/package.json), lines 2–3 and 33: Tesseract.js **7.0.0**, **Apache-2.0**. The deck contains no MIT attribution or conflicting dependency-version claim.
- [Check session](../lib/check-session.ts), lines 120–130: confirmation plus consent gate, and the exact server-bound fields `confirmed_text`, `has_panel`, `prescribed`.
- [Benchmark page](../app/eval/page.tsx), lines 12–25, 41–49 and 107–108: shared matcher; expected-tier comparison; missing fluocinolone coverage leaves the triple-combination example amber instead of expected red; this is not clinical accuracy.

Scope: editable slide text only; embedded image text and visual layout were not assessed. No DOCX, video, or live Devpost review was performed. Tests and live HTTP checks were not rerun: 371 tests are historical release evidence, and the current 15/15 live HTTP result was supplied by the requesting session. Neither is represented as clinical validation. The runtime-LLM absence is also a supplied project fact, consistent with the documented deterministic matcher architecture.
