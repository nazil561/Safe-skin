# SafeSkin progress

Updated 6 December 2026. Phase: deployed; submission draft reviewed and awaiting owner confirmation.

## Follow-up — 7 December 2026

- The owner confirmed team eligibility/rules agreement and authorised final submission. Devpost displayed Project submitted and the project under Submitted to the event. The earlier pending-submission entries below are historical.
- Investigated Noor's no-flags report. Her screenshots omit confirmed input, so the exact cause remains unresolved. Live mercury API and browser checks return the configured red finding.
- Added checked-input text/context and a correction action to results. Four desktop/mobile mercury regression journeys, existing unit/API tests, lint and build pass. See docs/mercury-report-2026-12-07.md.
- Added repeatable synthetic mercury test instructions to Devpost. No clinical master, historical benchmark expectation or submitted video was changed.

## Verified

- Shared v2.3 matcher, validated check endpoint and server PDF export.
- Frontend/mobile work through `7b95de8` reconciled with backend integration `d4ff8a2`; original histories preserved.
- Explicit label confirmation, prescription choice and server-transmission acknowledgement; optional history save.
- Legacy draft migration requires fresh confirmation/consent. Delete-all clears legacy/current local data.
- 371 unit/API tests, lint/build, 23 HTTP smoke checks and eight desktop/mobile browser journeys pass locally.
- Desktop/mobile downloaded PDFs parsed. Full npm audit reports zero vulnerabilities.
- Short member handoffs in `docs/team-handoff.md`; Noor's DOCX reviewed in `docs/noor-draft-review.md`.
- PR #3 merged to main (`8967c33`); both frontend and backend histories preserved. Main GitHub CI passed.
- Live at https://safeskin-five.vercel.app. 15 public HTTP checks and eight production browser journeys passed; both live PDF downloads parsed.

## Deployment maintenance

- Vercel direct CLI deployment is active. Automatic Git deployment awaits repository-owner permission for Vercel's GitHub App; no owner password is needed. See `docs/deployment.md`.

## Outstanding

- Mohammed: physical-phone photo OCR and phone PDF acceptance, issue #2.
- Noor: reviewed Word/PPTX copies are saved and the new 60.18-second video link is saved in Devpost. Check final preview and confirm her tool attribution, issue #1.
- Clinical lead: triple-combination benchmark gap (6/7 expected tiers; fluocinolone absent from v2.3). Do not edit the shared master without approval.
- Event: https://ai-for-medicine.devpost.com/. The live countdown/finalization reminder shows 6 December 2026 at 23:45 America/New_York (7 December at 09:45 PKT); the Rules body still says 4 December. This source conflict is recorded in submission/REVIEW-2026-12-06.md. The minimum video duration is 60 seconds. Final eligibility/rules agreement and submission remain a team action.
- Guided photo timeline and full offline reload are not implemented. First OCR use downloads assets from jsDelivr. Clinical validation is not performed.

## Submission review

- Pulled README-only update 811ea86 and repaired its incomplete run instructions, Node version, attribution and evaluation reproduction details.
- Corrected Tesseract.js/core licence to Apache-2.0 and clarified local worker processing versus asset-host privacy.
- Saved explicit Evaluation and benefits/harms sections in Devpost, retaining 6/7 development tiers and the known coverage gap. Added dated 21-request runtime-cost evidence and reproduction code; timings are not a clinical metric or held-out validation.
- Replaced old video with https://www.youtube.com/watch?v=bSQq2dfFGBA, verified file duration 60.181333 seconds. Final submit/rules checkbox left untouched.
- Reviewed originals preserved; corrected Word/PPTX copies are in Downloads. Copy-ready messages: submission/DISCORD_HANDOFF.md. No Discord messages were sent.

## Environment
_Detected 2026-12-06T19:09 by detect_environment.py — re-run after installing tools._

- Claude Code: not found on PATH
- Agent Teams env flag: not set
- **Available integrations:** Playwright (browser testing) (CLI 'playwright'); ffmpeg (demo video) (CLI 'ffmpeg')
- Not detected (do not rely on): Context7 (docs), Firecrawl (web extraction), GitHub MCP, Serena (code intelligence), Graphify (code graph), Superpowers (workflows), Planning with Files, Beads (tasks), Vibe Kanban, UI/UX Pro Max, Taste Skill, Claude Code Router, ECC, Frontend design skill, Canva (presentations), Image generation, Browser automation (other), Roblox Studio (MCP), Godot (MCP), Unity (plugin/MCP), Unreal Engine (MCP)
- MCP servers: none found
- Skills (6): hyperframes, hyperframes-cli, hyperframes-registry, media-use, reverse-any-video, style-sampling
- Plugins: none
- Agents (0): 0 definitions found
- CLIs: ffmpeg, ffprobe, gh, git, node, npm, npx, pip, playwright, py, python, python3, uv
