# Frontend architecture

## Where code belongs

- src/App.jsx composes providers, lazy routes, guards and per-page loading and error boundaries. Public paths and dashboard URLs remain stable.
- src/features contains admin, auth, career, chat, dashboard, interview, learning, profile and resume. Keep feature-specific hooks, components and pure helpers beside the screen that uses them.
- src/layouts contains DashboardLayout, Header and Sidebar. It composes feature entry points such as AiPanel.
- src/shared/ui contains feature-independent presentation. Shared modules accept props and read no auth or feature data. Keep reusable pure functions in src/shared.
- src/hooks contains cross-feature React hooks. src/context owns auth, sidebar and theme providers.
- src/api owns the HTTP boundary, including the encrypted auth service. Login and signup must go through this service. Never log form data or attach it to feedback.

## Data and interaction

Login and Signup provide route entry points for AuthPage. useAuthForm handles submission, password clearing, session setup, navigation and validation feedback. FormField links a visible label to its input. Associate field-level errors using aria-describedby.

Chat and AiPanel each use useChat. It owns paged history, send and clear state for the mounted view. Both screens load the latest 40 messages and support older pages. Pending history and mutations disable competing actions. Both views preserve messages after a failed clear. The query client reuses fresh chat history between routes. Sending and clearing invalidate it.

useProfileForm owns profile loading, tags and save operations. useAdminUsers owns dashboard data and mutations. DataTable accepts headers, rows and a renderRow callback. Return a tr with a stable key. DataTable supports server pagination and defaults to local pagination for filtered results.

## Design conventions

Use the existing system font and Tailwind scale. Use text-sm for input labels and body feedback, font-medium for labels and font-semibold for actions. Use the brand violet token for primary actions and red for destructive actions. The surface and field-input classes in src/index.css provide light and dark styling. Use p-6 for ordinary cards, p-8 for page content and gap-3 for adjacent controls.

Button defaults to type button. Explicitly set type submit for forms. Supply busy and a descriptive pending label. Use Modal for details and ConfirmDialog for destructive actions. Native dialogs contain focus and handle Escape. Confirmations start on Cancel.

Use Skeleton for predictable layouts, LoadingState for longer waits, EmptyState for successful empty results and ErrorState for persistent failures. useToast provides transient notifications for completed actions. The latest notification replaces its predecessor. Avoid putting secrets or server traces into a toast.

## Verification

Run npm test, npm run lint and npm run build with Node 24. Run npm run dev for manual checks. Check encrypted sign-in, refresh, logout cancellation with Escape, both chat views, profile save and admin search, pagination and cancellation using test data. Keep the frontend flag and backend encryption mode aligned.

## Phase 3 API and session state

- src/api/endpoints.js owns API paths. Axios applies a 90-second timeout, with a 10-second override for public-key requests. Auth submissions are never retried automatically.
- src/api/queryClient.js owns the TanStack Query client. Queries use a 30-second freshness period by default. Mutations invalidate their resource family. Changes to resumes, profiles and roadmaps also invalidate career advice.
- useAsync handles agent queries. readResource shares other in-flight reads. Pass the component's AbortSignal and abort on cleanup. The transport is cancelled only after the last reader leaves. Form drafts remain local to their screens.
- AuthContext exposes the current session from the query cache. A failed session check offers manual retry or sign-out. A 401 matching the current bearer token clears the session and cache. Protected navigation preserves the intended dashboard URL for login.
- Session transitions clear cached data. Other tabs reload on token changes. The current backend provides bearer tokens only. Cookie sessions, token renewal and server-side logout would require coordinated backend changes.
- Run npm test for encryption, pagination and query regressions. Verify cross-tab logout by opening a second authenticated dashboard tab and signing out in the first. The second should return to login.

## Phase 5 performance

The admin table requests 20 users per page and uses totalUsers from admin stats. Search waits 200 ms after typing and fetches the full list because the API lacks server-side filtering. Continuous scrolling also uses the full list and renders only a window of 80 px rows. Each page and the full list have separate query keys.

The dashboard layout loads on demand and stays mounted between dashboard routes. Sidebar state survives navigation.

Local Phase 4 to Phase 5 comparison
- Production JS referenced by index.html including preloads fell from 552,056 to 413,930 bytes, or 178,583 to 137,910 bytes with Node gzip. Route-specific downloads are excluded.
- Chrome with 10,000 synthetic users, three searches for Person 9999 at 30 ms per key. Median cumulative React Profiler render time dropped from 241 to 12 ms. Median elapsed time including typing and debounce changed from 789 to 726 ms. These are local development measurements with mocked responses.
- Chrome reached the last user with 14 data rows mounted. Check row height when changing table styles.

## Phase 6 career tools

Dashboard chat has two document workflows. Knowledge base uploads PDF, DOCX or TXT to /documents, polls queued and processing metadata, and supports replacement, retry and deletion. Questions use /documents/ask and display returned quotes with revision and chunk identifiers. Provider configuration comes from /agents/providers and does not guarantee upstream availability. The separate local reference option sends selected excerpts with ordinary chat messages only when enabled.

Document details load from GET /documents/{id}. Search passages sends a query to POST /documents/search and works with embeddings alone. Both search and question answering support a selected document or file type, a passage count from 1 to 10 and optional keyword ranking. The browser displays the text as supplied, with the document revision and passage number.

### Phase 7 workflow integration

Open AI Workflows at /dashboard/workflows. For example, choose Daily study plan and ask for a SQL practice session. POST /agents/runs returns a run ID. The page keeps the ID in the URL and polls GET /agents/runs/{id} while the run is active. The readiness assessment feeds the skill analysis, then the planner uses both. Expand each result to inspect the handoff. Use Ask a follow-up to send the completed run ID as parentId. The backend owns the conversation and enforces account access.

GET /agents/runs supplies up to 30 recent summaries. A failed run or one unchanged for five minutes can resume through POST /agents/runs/{id}/retry up to three attempts total. A network error while checking progress only requires a refresh. With chat disabled, past runs are still readable. Browser tests use synthetic API responses and do not verify live model quality.

### Phase 8 career tools

Jobs and Progress uses authenticated /career endpoints. Search reads public Greenhouse postings from three employer boards. Tracking stores a job on the signed-in account. Users apply separately. Earlier browser jobs stay local unless the user copies one. The comparison form sends text to the backend for a heuristic estimate, with an optional fallback to the latest uploaded resume. The saved report includes skill terms and section checks. The progress cards count all roadmap goals and saved interview summaries.

Daily Study Plan retrieves the last 30 saved plans and explicitly generates the current day on request. Completion and optional reminder time persist on the server. The reminder appears inside the open dashboard in local browser time until the plan is complete or the reminder is cleared. The mock interview screen can opt in to saving the role, score and generated summary. Existing local scores remain separate. Per-answer evaluation stays in the active session.

## Phase 7 incremental TypeScript migration

Run npm run typecheck, npm run format:check, npm run lint, npm test and npm run build before review. Use npm run format to format migrated modules. Vite transpiles TypeScript and tsc checks types separately without emitting files. Strict checks cover TypeScript under src. Existing JavaScript remains interoperable with allowJs and checkJs disabled.

The auth context and provider share SessionUser and AuthState. Document query and mutation contracts live in src/api/knowledge.ts. KnowledgeBase, ProviderBadge and useMediaQuery demonstrate typed API calls, props and subscriptions. API types describe expected payloads and do not validate runtime data. Use unknown for untrusted values and narrow before use. Migrate additional features individually with their tests.

## Phase 8 security and regression testing

Run npm run check with Node 24 and Chrome installed. It runs ESLint, type checking, formatting checks, Node tests, Vitest with jsdom, a production build and Playwright. Run npm run test:ui or npm run test:e2e separately for focused work. Playwright starts an isolated Vite instance on port 5174, uses synthetic users and intercepts the test API. It leaves port 5173 available for manual backend checks.

Session guards wait for verification and require a user ID. Admin routes require the admin role. The backend remains responsible for authorization. Axios restricts requests to the configured API origin and path, requires HTTPS in production and omits bearer credentials from public authentication routes. Expired sessions clear credentials and cached data only when the failing request used the current token.

The access token lives in memory. A host-only HttpOnly cookie supplies refresh credentials. Local storage holds a random change marker only. Keep raw API diagnostics out of the UI. Chat skips raw HTML and images, and external resource links allow only HTTP or HTTPS without embedded credentials.


### Phase 8.1 - New-account behavior

Dashboard first checks the saved roadmap, then checks the latest resume when there are no goals. Both GET requests can return HTTP 200 with JSON null. A new account sees the upload prompt. A saved resume with analysisJson null gets a retry action. A genuine request error stays visible. Collection endpoints still return arrays and missing goal IDs still return 404.

Run npm run check for browser fixtures covering empty accounts, pending analysis and a database outage. For a full encrypted account journey, run the frontend on localhost port 5173 with encryption enabled and use npm run test:journey in the sibling backend. That test directs API calls to an isolated Express instance and rolls back the local database transaction.

## Phase 8.3 private originals (2026-12-25)

ResumeFiles lists account versions and refreshes the analysis after deletion. KnowledgeBase offers downloads for saved originals. PrivateDownload requests a download with the authenticated API client. Local bytes use a temporary browser object URL. For R2 the browser follows a short-lived HTTPS download URL directly without sending the app bearer token. No storage credentials belong in Vite. Browser checks used mocked responses. Live R2 verification remains pending.

## Phase 9.1 sessions (2026-12-26)

AuthContext restores sessions through POST /auth/refresh followed by GET /auth/me. Login and signup return an access token valid for up to 15 minutes. Session expiry is fixed at seven days. The Axios client sends X-Session on refresh and logout, shares concurrent refreshes and retries an expired bearer once. Web Locks serialize cookie changes on supported browsers. A stale tab should reload on marker changes. Logout waits for server confirmation before clearing the query cache and navigating. A connection failure asks the user to retry.

The frontend check passed with 22 logic, 10 UI and 10 browser tests plus production build. Chrome to local Express and PostgreSQL verified encrypted authentication and reload with synthetic users. HTTPS deployment still needs a real-browser check for cross-site cookie blocking. Existing users sign in again after the upgrade.

## Phase 9.2 AI usage (2026-12-26)

The shared API message helper distinguishes the daily AI allowance response from short rate limits. A daily 429 explains the midnight UTC reset. The server counts provider attempts per account, including retries and embeddings. The client does not guess the balance. All 22 frontend logic tests passed.

## Phase 9.3 verification (2026-12-26)

The updated lockfile passed npm audit with zero reported vulnerabilities at this revision. CI now audits dependencies with a high-severity failure threshold and runs logic and UI tests before lint and build. Locally the production build, 22 logic tests, 10 UI tests and 10 Playwright cases passed. A separate Chrome check rendered the login form against the existing Vite server. Hosted CI and production cookie behavior have not been exercised.

## Phase 10 performance (2026-12-26)

The chat API helper requests recent=41 and displays the latest 40 records. An extra result indicates another page. Load older messages supplies the oldest displayed ID as before and prepends results. The useChat hook adjusts scrollTop using the change in log height. Automatic scrolling follows the newest message, so prepending older pages leaves the reader in place. Memoized message components avoid repeat rendering of unchanged message objects. Clearing the conversation also resets paging.

The local frontend check passed 22 logic tests, 10 UI tests, 12 browser cases and the production build. Browser fixtures verified 83 messages in both AI Mentor and the wide dashboard. The backend performance report records a synthetic 2,000-message initial body reduction of 97.9%. This measures HTTP payload, not a guaranteed browser render speed or hosted latency.
