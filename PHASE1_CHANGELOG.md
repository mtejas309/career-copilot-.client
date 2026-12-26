# Phase 1 — Frontend reliability and lint cleanup

- Restore latest saved resume on page mount, distinguish pending analysis from no resume, allow retry without another upload, and validate file extension/size client-side.
- Send explicit goal completion boolean and disable an in-flight goal control. Display failures instead of silently rolling state back.
- Use the correct 100-point interview overall score and topRecommendations contract. Retry final summary without collecting answers a second time.
- Handle absent profiles and submit null for cleared salary/study-hours values.
- Avoid global redirect on unsuccessful login/signup. Preserve tokens on transient session restoration errors; guard session restoration after unmount/token changes.
- Separate context/hook exports from providers, remove unused variables/props, derive useAsync loading state from the currently requested stable function, and use local message sequence IDs instead of wall-clock values. Full ESLint now passes.
- Add CI workflow for dependency install, lint and production build.
- No new package dependencies or major UI redesign.

## Test evidence and rollout
All local frontend JavaScript/JSX source parsed successfully and ESLint passed after fixing 12 baseline errors. Local Vite build could not complete because the supplied dependencies contain Windows native modules rather than Linux Rolldown binaries. GitHub CI performs a clean dependency installation and build.
Deploy this together with the matching Phase 1 backend because goal PATCH payload changed and resume retry is a new route. Verify sign-in, upload and refresh, analysis retry, goal update, interview summary and profile clearing with a staging/test account before production merge. Full browser and live API tests have not been run.
