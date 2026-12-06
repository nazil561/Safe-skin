# SafeSkin visual direction

**Direction:** Calm workspace, adapted for a careful consumer-health label review.

People may arrive worried or unsure. The interface should feel neutral and legible, not alarmist: warm paper surfaces, quiet typography, one steady action color, and red/amber/green only as semantic rule-result cues. The product UI—not stock medical imagery—is the visual focus.

## Tokens

- Background `#fbfaf8`; cards `#ffffff`; quiet surface `#f5f4f1`; border `#e8e6df`.
- Text `#1f1e1c`; secondary `#5f5d58`; muted `#77736c`.
- Primary action `#276c59`; danger `#b42318`; caution `#8a6100`; clear-rule-match `#216746`.
- Inter for UI and the existing Georgia-family display face for headings. Keep colors in `app/globals.css` tokens, not one-off component styles.

## Interaction rules

- Separate OCR from human-confirmed text; never send the image or unreviewed OCR to the matcher.
- Explain the server request before users continue. Store completed history only after an explicit save action.
- Keep the synthetic-sample fallback conspicuously labeled; it is not a product assessment.
- Result screens identify rule version, match type, review status, and source status. A no-match result is not a safety guarantee.
- Honor keyboard focus and reduced-motion preferences; keep the main three-step flow usable at 390px wide.

## Audit note

The UI audit reports one remaining type-scale warning across the inherited app. Compact rule IDs/source metadata and the larger responsive heading steps are intentionally distinct; the small metadata styles should be reviewed during a dedicated design-system consolidation rather than changed ad hoc in the safety-result screens. The latest audit reports no hardcoded colors or other errors.
