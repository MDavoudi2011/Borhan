# Testing guide

Borhan uses four test layers. Pick the lowest layer that can prove the behavior; keep deterministic fixtures everywhere and never require live Supabase or Lean services for the default suites.

## Layers and commands

| Layer | What it owns | Runner | Command |
| --- | --- | --- | --- |
| Unit | Pure logic in `src/lib` and `src/engine` (schemas, guards, Lean checker, progress store, AI fallback, rate limiter) | Node test runner + `tsx` | `npm test` |
| Component / hook | React components, hooks, dialogs, keyboard behavior and jsdom rendering with mocked Supabase/server dependencies | Node test runner + Testing Library + jsdom | `npm test` |
| API route | Route handlers in `src/app/api/**` and `/auth/callback`: auth, validation, rate limits, error mapping and response headers | Node test runner with injected server dependencies | `npm test` |
| E2E | Real production build in a browser: routing/guards, auth/onboarding, learn, practice, projects, community, leaderboard, profile, accessibility, security, performance, resilience and visual regression | Playwright | `npm run test:e2e` |

Additional verification commands:

| Command | Purpose |
| --- | --- |
| `npm run test:coverage` | Run unit/component/API tests with c8 coverage thresholds and write `coverage/` |
| `npm run test:e2e` | All Playwright projects except visual (Chromium, Firefox, WebKit, mobile Chromium) |
| `npm run test:e2e:cross-browser` | Firefox + WebKit tagged `@cross-browser` |
| `npm run test:e2e:visual` | Visual regression project, updates only missing baselines |
| `npm run verify:content` / `verify:projects` / `verify:hybrid` | Static curriculum, project and Lean hybrid pipeline checks |
| `npm run verify:chunks` | Scans the production build for eager KaTeX chunks on math-free list pages |
| `npx next typegen && npx tsc --noEmit` | Generate Next.js route types and typecheck |
| `npm run lint` | ESLint |

Local setup for E2E is automatic: `playwright.config.ts` starts `e2e/start-app.ts`, which launches the in-memory mock Supabase on port 54321, builds Next with mock env vars, and serves `next start` on port 3100. No `.env.local` or real keys are needed. For faster iterations reuse an already-running server (`reuseExistingServer: !CI`) or pass `E2E_SKIP_BUILD=1` when the build is current.

## Directory layout and naming

```text
tests/
  *.test.ts                  Unit tests for src/lib, src/engine and shared helpers
  api/*.test.ts              API route handler tests
  components/*.test.tsx      Component tests (Testing Library + jsdom)
  hooks/*.test.tsx           Hook tests (renderHook + jsdom)
  lib/*.test.ts              Deeper module tests (community, projects, auth, AI, Lean)
  helpers/                   Shared test doubles and render helpers
  setup/dom.ts               jsdom + Testing Library setup for component/hook tests
e2e/
  fixtures/data.ts           Deterministic users, seeded rows and mock credentials
  fixtures/auth.ts           Supabase SSR auth cookie/session builders
  fixtures/test.ts           Base test with mock reset, role cookies and failure/seed controls
  mock/server.ts             In-memory Auth + PostgREST + Storage mock
  mock/start.ts              Standalone mock launcher
  setup/auth.setup.ts        Storage states for fixture roles
  start-app.ts               Mock + production build + next start for Playwright
  specs/*.spec.ts            Playwright specs
  specs/__screenshots__/     Visual baselines
scripts/
  run-tests.mjs              Discovers tests/**/*.test.ts(x) and runs node --test via tsx
  verify-*.ts, verify-chunks.mjs
```

Naming rules:

- Unit/API files: `<subject>.test.ts`; component/hook files: `<subject>.test.tsx`.
- E2E specs: `<area>.spec.ts` (for example `community-feed.spec.ts`, `accessibility.spec.ts`).
- E2E test titles that must run in Firefox/WebKit carry `@cross-browser`; mobile-key tests carry `@mobile`. The Playwright projects filter on these tags, and visual tests live only in `visual.spec.ts`.
- Prefer behavior assertions over implementation details; keep failure messages descriptive.

## Adding a test

1. **Unit**: put pure-logic tests in `tests/` or `tests/lib/`, import from `src/`, use `node:test` and `node:assert/strict`. Example: `tests/rate-limit.test.ts`.
2. **Component/hook**: add `// @vitest-environment` style setup only through `tests/setup/dom.ts`; render with helpers in `tests/helpers/render.tsx` and mock server dependencies with `tests/helpers/server-deps.ts`. jsdom needs `(globalThis as any).self = globalThis` before rendering Next `<Link>`.
3. **API route**: use `tests/helpers/api.ts` to build `Request` objects and inject dependencies through `src/lib/server-deps.ts` (client factories, `scheduleAfter`, `markDynamic`) so `next/server` request-scope APIs never run outside a request. See `tests/api/projects-routes.test.ts`.
4. **E2E**: add a spec under `e2e/specs/`, import `test`/`expect` from `../fixtures/test`, use fixture constants from `../fixtures/data`, and reset/seed through the `mock` fixture. Use `page.goto` against routes served on port 3100. Tag cross-browser/mobile coverage when the flow is part of a key journey.

## Coverage

`.c8rc.json` enables `all: true` over `src/lib/**` and `src/engine/**`, excludes `**/*.d.ts` and `src/lib/supabase/types.ts`, and enforces:

- lines ≥ 70%
- statements ≥ 70%
- functions ≥ 70%
- branches ≥ 60%

`npm run test:coverage` writes text, LCOV and JSON summary reports to `coverage/`. CI uploads the `coverage/` directory as an artifact. Coverage is a floor, not a goal; API routes, components and E2E are covered by their own suites.

## CI jobs and required checks

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`:

- **verify** — `npm ci`, `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm run test:coverage`, `verify:content`, `verify:projects`, `verify:hybrid`; uploads `coverage/`.
- **e2e** — installs Chromium, Firefox and WebKit with dependencies, runs Playwright against the production build with the local mock only (Chromium all specs + Firefox/WebKit `@cross-browser` + mobile Chromium `@mobile`), runs `npm run verify:chunks` against the build, and uploads `playwright-report/` and `test-results/` (traces/screenshots/videos) on every run.
- **visual** — runs `visual.spec.ts` in Chromium on Linux with a documented Linux font tolerance; uploads the Playwright report and test results.

Recommended branch protection required checks: `verify`, `e2e` (and `visual` once baselines are confirmed stable on the runner). No secrets or live Supabase/Lean access are required.

## Feature-to-test matrix

| Area | Unit / component / API | E2E |
| --- | --- | --- |
| Landing / public pages / metadata / 404 | `tests/content-verification.test.ts`, `tests/lib/format-date-utils-site.test.ts`, `tests/components/ui-primitives.test.tsx` | `public.spec.ts`, `smoke.spec.ts`, `route-matrix.spec.ts`, `layout.spec.ts` |
| Auth, guards, redirects, OTP, reset | `tests/proxy-guard.test.ts`, `tests/auth-callback.test.ts`, `tests/api/auth-callback-route.test.ts`, `tests/lib/auth-actions.test.ts`, `tests/forgot-password-redirect.test.ts`, `tests/cron-auth.test.ts` | `auth.spec.ts`, `route-matrix.spec.ts`, `resilience.spec.ts`, `security.spec.ts` |
| Onboarding | `tests/lib/profile-onboarding-actions.test.ts`, `tests/lib/data-invariants.test.ts` | `onboarding.spec.ts`, `resilience.spec.ts`, `route-matrix.spec.ts` |
| Learn / lesson runner | `tests/lesson-runner.test.ts`, `tests/lesson-keyboard.test.ts`, `tests/lesson-navigation.test.ts`, `tests/hooks/use-lesson-runner.test.tsx`, `tests/lean-checker.test.ts`, `tests/lib/lean-checker-deep.test.ts`, `tests/lean-editor.test.ts`, `tests/lean-output-adapter.test.ts` | `learn.spec.ts`, `accessibility.spec.ts`, `visual.spec.ts` |
| Practice / daily challenge | `tests/practice-workspace-reset.test.ts`, `tests/practice-mobile-filters.test.ts`, `tests/practice-completions.test.ts`, `tests/hooks/use-progress.test.tsx`, `tests/progress-store.test.ts`, `tests/progress-sync.test.ts`, `tests/lib/ai-daily-challenge.test.ts`, `tests/api/cron-daily-challenge.test.ts` | `practice.spec.ts`, `resilience.spec.ts`, `visual.spec.ts` |
| Projects workspace | `tests/lib/projects.test.ts`, `tests/lib/projects-client.test.ts`, `tests/projects-search.test.ts`, `tests/projects-save-merge.test.ts`, `tests/projects-cache-key.test.ts`, `tests/project-verify-files.test.ts`, `tests/project-list-counts.test.ts`, `tests/project-comments-pagination.test.ts`, `tests/api/projects-routes.test.ts`, `tests/api/project-comments-routes.test.ts`, `tests/api/project-actions-routes.test.ts` | `projects.spec.ts`, `visual.spec.ts` |
| Community | `tests/lib/community.test.ts`, `tests/api/community-routes.test.ts`, `tests/components/ui-primitives.test.tsx` | `community-feed.spec.ts`, `community-detail.spec.ts`, `visual.spec.ts` |
| Leaderboard | `tests/leaderboard-projection.test.ts`, `tests/api/leaderboard-users.test.ts`, `tests/components/leaderboard-spotlight.test.tsx` | `leaderboard.spec.ts`, `visual.spec.ts` |
| Profile | `tests/auth-profile-hydration.test.ts`, `tests/profile-actions.test.ts`, `tests/lib/profile-onboarding-actions.test.ts`, `tests/api/leaderboard-users.test.ts` | `profile.spec.ts`, `layout.spec.ts`, `visual.spec.ts` |
| Accessibility | `tests/components/ui-primitives.test.tsx`, `tests/hooks/use-dialog-focus.test.tsx`, `tests/lesson-keyboard.test.ts` | `accessibility.spec.ts` (axe scans, modals, drawer, reduced motion, touch targets) |
| Security | `tests/security-headers.test.ts`, `tests/same-origin.test.ts`, `tests/read-json.test.ts`, `tests/rate-limit.test.ts`, `tests/signature-guard.test.ts`, `tests/api/lean-routes.test.ts` | `security.spec.ts` |
| Performance / bundles | `tests/instant-shell-suspense.test.ts`, `scripts/verify-chunks.mjs` | `performance.spec.ts` |
| Lean runner / hybrid | `tests/lean-warmup.test.ts`, `tests/lean-check-request.test.ts`, `tests/lean-checker.test.ts`, `tests/lib/lean-checker-deep.test.ts`, `tests/lib/lean-libs.test.ts`, `tests/api/lean-routes.test.ts`, `scripts/verify-hybrid.ts` | `resilience.spec.ts`, `community-detail.spec.ts` |

## E2E mock, auth state and failure injection

The mock server (`e2e/mock/server.ts`) is an in-memory HTTP server implementing the Supabase Auth, PostgREST, RPC and Storage endpoints used by the app. Every test resets it to deterministic seeded data before running (`fixtures/test.ts`), so tests never share state.

- **Fixture users** (`e2e/fixtures/data.ts`): `onboarded`, `newUser`, `admin`, `second`, `unconfirmed`. Passwords are `password123`; valid OTP is `123456`.
- **Auth storage state** (`e2e/fixtures/auth.ts`): `storageStateFor(role)` builds the exact `@supabase/ssr` cookie `sb-127-auth-token` = `base64-<base64url(session)>` for `http://127.0.0.1:54321`. In a spec, set the role with `test.use({ role: "onboarded" })` or per-test fixture `{ role }`; guest is the default. `e2e/setup/auth.setup.ts` also writes Playwright storage states under `e2e/.auth/`.
- **Seeding**: `await mock.seed({ set, append, update })` adds or patches rows in mock tables (for example `append: { forum_posts: [...] }` or `update: [{ table, match, patch }]`).
- **Failure injection**: `await mock.fail({ match: "rest/v1/forum_posts", method: "POST", status: 500, times: 1 })` returns an HTTP error for matching URLs; `abort: true` drops the socket (Supabase-js retries aborted network calls once, so abort rules are persistent; clear with `mock.clearFailures()`). `delayMs` simulates slow responses for loading/race tests. Matching is `req.url.includes(match)`.
- **Inspection**: `await mock.state()` and `await mock.calls()` expose tables, users, storage keys, active failures and recorded requests.
- **Control API**: `POST /__mock/reset { scenario?: "default" | "empty" }`, `POST /__mock/failures`, `DELETE /__mock/failures`, `POST /__mock/seed`, `GET /__mock/state`, `GET /__mock/calls`, `GET /__mock/health`.

For API-level tests, dependency seams in `src/lib/server-deps.ts` and `tests/helpers/server-deps.ts` replace Supabase clients and `next/server` `after()`/`connection()` calls; deterministic in-memory Supabase doubles live in `tests/helpers/supabase.ts`.

## Visual regression baselines

Visual tests (`e2e/specs/visual.spec.ts`) cover landing, login, learn roadmap, practice workspace, project workspace, community feed, leaderboard and profile in light/dark × desktop 1440×900 / mobile 390×844. They use the `onboarded` fixture role, a fixed clock (`2026-12-22T12:00:00.000Z`), seeded mock data, masked `<time>` elements, disabled animations and hidden caret.

Update baselines only after intentional UI changes, on the same OS/font environment as CI when possible:

```bash
npx playwright test e2e/specs/visual.spec.ts --project=visual --update-snapshots
```

Baselines live in `e2e/specs/__screenshots__/visual.spec.ts/`. To keep snapshots stable across Linux CI font rendering, the spec allows a `maxDiffPixelRatio` of 0.03 (configurable via `VISUAL_MAX_DIFF_RATIO`); inspect the diff artifacts in `playwright-report/`/`test-results/` before accepting changes. If a Linux runner differs materially, regenerate baselines in the CI environment and commit them rather than widening tolerance indefinitely.

## Known environment limitations

- **No live Supabase/Lean locally or in default CI.** Default tests run against the deterministic mock and the local static Lean fallback. The following require a real backend and are not verified by default suites: SQL migrations and RPC behavior in Postgres, RLS policies, pgTAP tests (`supabase test db`), real Supabase Auth/email/OTP delivery, Storage policies, and live Lean runner (`LEAN_RUNNER_URL`/`LEAN_RUNNER_SECRET`, `VERIFY_LIVE_RUNNER=1`). Run those against a linked Supabase project and Lean service before releases that touch migrations, RLS, auth delivery or the Lean runner.
- **Session cookies are not `HttpOnly`.** `src/lib/supabase/cookie-options.ts` sets `SameSite=Lax`, `Path=/` and `Secure` for HTTPS/production, but the browser Supabase client must read the session cookie, so it cannot be `HttpOnly` without changing the client architecture.
- **`"use cache"` curriculum data** is seeded through the mock during the E2E build; runtime failure-injection tests for initial curriculum load are therefore not triggerable in E2E and are covered by unit tests (`tests/lib/data-invariants.test.ts`).
- **Visual snapshots** are rasterized per OS/font stack. Baselines generated on Windows may differ slightly on Linux CI; treat CI as the source of truth for baseline updates when the visual job runs there.
- **jsdom RTL caveat.** jsdom does not fully implement RTL layout/geometry; visual and keyboard-layout behavior is asserted in Playwright instead.
