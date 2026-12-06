# Integration review — 6 December 2026

## Incoming work

The previous backend/integration release is `d4ff8a2`. Remote `main` has three separate commits after the shared base `84e99bb`:

- `a1853dd`: draft persistence and optional local history.
- `cdc7405`: mobile layout, OCR errors and disclosure.
- `7b95de8`: narrower layout headers.

No pull requests or deployment records were present at inspection. Both team issues remain open. Noor attached a DOCX to issue #1; there are no acceptance notes on issue #2.

## Conflict resolutions

Six overlapping files required reconciliation. The integrated flow uses `lib/check-session.ts` for tab-scoped drafts and `lib/client-store.ts` for optional completed reviews/profile fields. It retains explicit text-sharing acknowledgement, an explicit prescription answer, the authoritative v2.3 API, and a server-generated PDF. The incoming `window.print()` export and older matcher are replaced by those existing integrations.

Mobile changes are retained: wrapping headers/actions, 44px primary controls, readable textarea size and OCR connection guidance. Old `ss_draft_v1` drafts restore their text and prescription answer, but require fresh confirmation and consent. Old completed records remain readable and are labelled as legacy. Delete-all clears both generations of draft/preference data.

Independent code review found that merely restoring a legacy draft could leave the persistent copy behind. Migration now transfers it to tab session storage and removes the old persistent key after successful transfer. Desktop and mobile regression checks verify that a fresh tab cannot resurrect that draft.

Additional fixes: history's “Back to list” now dismisses a URL-selected record; editing a completed check cannot retain a stale saved-record link; requests have timeouts; OCR results cannot overwrite a draft after leaving the page.

## Evidence and boundaries

The approved JSON is unchanged. The seven-case benchmark exposes an existing mismatch: the triple-combination example expects red but v2.3 returns amber because fluocinolone is not configured. The failure is displayed and requires clinical-lead review; expectations have not been rewritten to manufacture a pass.

Automated browser coverage includes 1440px and 390px layouts, explicit prescription choice, Back restoration, confirmation invalidation, API payload privacy, PDF bytes/download, optional saving, deletion, route guards, legacy draft migration, and sample-only network-failure fallback. Executed results are recorded in deployment.md after the run.
