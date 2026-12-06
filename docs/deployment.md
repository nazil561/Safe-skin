# Deployment

## Running and verifying

Use Node 24 and `npm ci`. Run `npm run build` followed by `npm start` for production. The app needs a Next.js server: a static-only host cannot serve `/api/check` or `/api/report`. No API key, database, account system or runtime secret is required.

Checks: `npm test`, `npm run lint`, `npm audit --audit-level=high`, `npm run build`, `npm run test:smoke`, and `npm run test:e2e`. Browser tests start their own production server on loopback port 3100. To check an existing deployment, set `SAFESKIN_TEST_URL` to its HTTPS origin before running `npm run test:e2e`.

GitHub Actions runs the same checks for pull requests and main. Keep the canonical rule JSON unchanged when updating deployment settings.

## Hosting

Vercel should use the Next.js preset, repository root, Node 24, `npm ci`, and `npm run build`, with the default output directory. Connect `nazil561/Safe-skin` and use `main` as the production branch. Deploy the reconciled commit, not the older unmerged frontend.

The account-owned Vercel project is `safeskin`. CLI authentication and project creation succeeded. Connecting the teammate-owned GitHub repository was rejected by Vercel's repository-access check, so the initial release uses direct CLI source deployment. GitHub Actions still verifies main and pull requests; automatic Vercel deployment on push is not configured until the repository owner grants the Vercel installation access. Manual production updates use `npx vercel deploy --prod --yes` from a clean, tested checkout linked to this project.

Photos and raw OCR stay in the browser. Confirmed text goes to the stateless API after acknowledgement. Application handlers do not store or log it; hosting access-log and retention settings need a separate account review. First-use Tesseract worker/core/model downloads require network access. Full offline reload and self-hosted OCR assets are not implemented.

## Current release

The reconciled build passed 371 unit/API tests, lint, production build, 23/23 HTTP smoke checks, and eight automated browser journeys (1440px and 390px). Both browser-downloaded PDFs parsed with `pypdf` and include rules v2.3. `npm audit --audit-level=high` reported zero vulnerabilities after the targeted tooling patches. The initial parallel browser run exceeded a 45-second total budget on two desktop tests; sequential execution passed all eight in 49 seconds. CI retains two workers with a 90-second test budget.

Deployment is in progress. The live URL and source commit will be recorded after verification. Physical-phone OCR and phone PDF opening remain assigned to Mohammed; clinical accuracy is not established by automated checks.
