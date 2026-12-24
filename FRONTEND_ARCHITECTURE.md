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

Chat and AiPanel each use useChat. It owns history, send and clear state for the mounted view. Pending history and mutations disable competing actions. Both views preserve messages after a failed clear. The hook does not maintain a cross-route cache.

useProfileForm owns profile loading, tags and save operations. useAdminUsers owns dashboard data and mutations. DataTable accepts headers, rows and a renderRow callback. Return a tr with a stable key. Filtering runs before local pagination, which defaults to 20 rows. Key the table by filter to reset the page. The API still returns the entire list.

## Design conventions

Use the existing system font and Tailwind scale. Use text-sm for input labels and body feedback, font-medium for labels and font-semibold for actions. Use the brand violet token for primary actions and red for destructive actions. The surface and field-input classes in src/index.css provide light and dark styling. Use p-6 for ordinary cards, p-8 for page content and gap-3 for adjacent controls.

Button defaults to type button. Explicitly set type submit for forms. Supply busy and a descriptive pending label. Use Modal for details and ConfirmDialog for destructive actions. Native dialogs contain focus and handle Escape. Confirmations start on Cancel.

Use Skeleton for predictable layouts, LoadingState for longer waits, EmptyState for successful empty results and ErrorState for persistent failures. useToast provides transient notifications for completed actions. The latest notification replaces its predecessor. Avoid putting secrets or server traces into a toast.

## Verification

Run npm test, npm run lint and npm run build with Node 24. Run npm run dev for manual checks. Check encrypted sign-in, refresh, logout cancellation with Escape, both chat views, profile save and admin search, pagination and cancellation using test data. Keep the frontend flag and backend encryption mode aligned.
