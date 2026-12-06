# Copy-ready information for the team

SafeSkin is live at https://safeskin-five.vercel.app. Public repo: https://github.com/nazil561/Safe-skin. README and run instructions: https://github.com/nazil561/Safe-skin/blob/main/README.md. The frontend/backend merge is complete. The latest new commit only changed the README; I repaired its cut-off run instructions and corrected the technical details.

**OCR and licence:** Tesseract.js 7.0.0 and tesseract.js-core 7.0.0 use Apache-2.0, not MIT. They run OCR in the browser. jsDelivr supplies the worker/core and English model files. Photos and raw OCR are not uploaded to the matcher. SafeSkin's own repository licence is MIT, which is separate from the OCR dependency licence.

**Backend tools:** Next.js route handlers on Node.js 24.x, TypeScript, the shared deterministic v2.3 JSON matcher, server-generated PDF reports and Vercel hosting. The endpoints are POST /api/check, POST /api/report and GET /api/health. No database, runtime LLM or API key is required.

**How the seven examples are scored:** Each synthetic example has an expected red, amber or green tier. It passes only when the actual tier matches. Six of seven pass, which is 85.7%, rounded to 86%. Triple combo expects red but returns amber because fluocinolone is absent from the approved rules. We kept the failure visible. This is a development sample check, not clinical accuracy or OCR accuracy. A separate measured time cost was 0.2824 seconds per API check at the median over 21 requests; it excludes OCR and human review and varies with the network.

**AI tools:** OpenCode assisted backend work, integration, testing, deployment and review. The team's document also names Eidon for code help and Claude for the script/description. Each person should confirm the tools they actually used before submission. These are development tools; the app does not use an LLM to generate medical advice.

**Run it:** Install Node.js 24.x. Run `git clone https://github.com/nazil561/Safe-skin.git`, `cd Safe-skin`, `npm ci`, then `npm run dev`. Open http://localhost:3000. No .env setup or secret key is required. For production, run `npm run build`, then `npm start`. To reproduce the seven-case evaluation and API timing sample, run `node --experimental-strip-types scripts/evaluate-submission.mts` after installing dependencies.

**Noor:** The new video is https://www.youtube.com/watch?v=bSQq2dfFGBA and measures 60.18 seconds, so it clears the 60-second minimum. It replaces the earlier 57-second upload. The corrected story, OCR licence, Evaluation section and screenshot captions are saved in Devpost. Please check the final preview and use the reviewed document/slides. Do not call 6/7 clinical accuracy. The recording includes general package text in its OCR example; that is not proof of accurate ingredient-only extraction.

**Mohammed:** Please record one short real-phone test note with phone/browser, what photo you used, whether OCR needed corrections, and whether the PDF opens. The existing video shows one photo flow, but it does not establish systematic phone acceptance. Keep only the ingredient panel before confirmation, not the product's marketing text.

**Rahaf:** Please confirm your contribution and any AI tools you used so the team credits are complete. The clinical rule owner separately needs to review the Triple combo gap. We have not added fluocinolone or changed the master.

**Saad:** The code, run instructions, deployment and submission draft have been checked. The new video link is saved. Confirm all four members meet student eligibility and that the AI attribution is complete, then personally agree to the rules and submit when ready. Automatic Vercel deploys can be connected later when the repository owner grants app access.

The live countdown and finalization page show **6 December 2026, 11:45 PM Eastern**, which is **7 December, 9:45 AM Pakistan time**. The Rules page body still says 4 December. This conflict is recorded; use the live page as the current operational countdown and verify with the organiser if needed. Do not delay final checks while waiting for automatic deployment access.
