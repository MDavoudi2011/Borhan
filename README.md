# برهان (Borhan)

Interactive Persian-language platform for learning mathematical proof with Lean 4: lessons, practice exercises, daily challenges, a community forum, and collaborative Lean projects.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) with React 19 and TypeScript
- Tailwind CSS 4 for styling (RTL-first UI)
- [Supabase](https://supabase.com) for auth, Postgres, storage and RPCs
- Lean 4 kernel runner (optional remote service) + local static fallback
- KaTeX for math rendering, Zod for validation, Gemini for daily-challenge generation

## Prerequisites

- Node.js 22 (or 20.9+)
- npm (the repo commits `package-lock.json`)
- A Supabase project (for auth/database)
- Optional: a Lean 4 runner service exposing `/health` and `/check`

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and fill in the values:

   ```bash
   cp .env.example .env.local
   ```

3. Apply the database migrations (see [Database migrations](#database-migrations)).

4. Start the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

The landing page lives at `src/app/(marketing)/page.tsx`; the app routes are under `src/app/(app)/`.

Route access is enforced in `src/lib/auth/route-guard.ts` (used by `src/proxy.ts`): `/learn`, `/practice`, `/leaderboard`, and `/profile` require authentication and completed onboarding. `/projects`, `/community`, and `/u/[id]` are public and guest-readable; signed-in users who have not finished onboarding are redirected client-side by `OnboardingGuard`.

## Environment variables

All variables are listed in [`.env.example`](.env.example).

| Variable | Required | Where it is used | How to obtain / configure |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Browser/server Supabase clients (`src/lib/supabase/env.ts`, `src/lib/supabase/admin.ts`) | Supabase Dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Browser/server Supabase clients | Supabase Dashboard → Project Settings → API → `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | For cron | Admin client in the daily-challenge cron route | Supabase Dashboard → Project Settings → API → `service_role` key (server-only; never expose to the client) |
| `CRON_SECRET` | For cron | `GET /api/cron/daily-challenge` Bearer auth | Generate a random secret (e.g. `openssl rand -hex 32`) and set the same value in the deployment platform |
| `GEMINI_API_KEY` | For cron | Daily challenge generation (`src/lib/ai/generate-daily-challenge.ts`) | Google AI Studio API key |
| `GEMINI_MODEL` | No | Daily challenge model override | Defaults to `gemini-3.5-flash-lite` |
| `LEAN_RUNNER_URL` | No | Remote Lean 4 runner requests (`src/lib/lean/warmup.ts`, verification scripts) | URL of the Lean runner service; without it, checks use the local static fallback |
| `LEAN_RUNNER_SECRET` | No | Authenticated `/check` calls to the Lean runner | Shared secret configured on the runner |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical URLs, `sitemap.xml`, `robots.txt`, Open Graph image (`src/lib/site.ts`) | Production origin, e.g. `https://borhan.example.com`; falls back to Vercel URL env vars, then `http://localhost:3000` |
| `VERIFY_LIVE_RUNNER` | No | `scripts/verify-hybrid.ts` | Set to `1` to opt in to probing `LEAN_RUNNER_URL`’s `/health` endpoint |

## Database migrations

SQL migrations live in `supabase/migrations/` and must be applied in filename order (timestamps ascending). The schema covers profiles, progress, curriculum (units/lessons/steps), practice exercises, daily challenges, leaderboard RPCs, community forum, and the projects workspace.

With the [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Or apply them manually with `psql`/the SQL editor, executing each `supabase/migrations/*.sql` file in ascending filename order. Migration files contain their own `begin; ... commit;` blocks.

pgTAP database tests live in `supabase/tests/` and can be run with `supabase test db` against a local Supabase/Postgres instance.

## Cron job

`vercel.json` schedules `GET /api/cron/daily-challenge` at `35 20 * * *` (UTC), which is 00:05 Asia/Tehran.

- Set `CRON_SECRET`, `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL` in the deployment environment.
- Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` automatically when `CRON_SECRET` is configured.
- Manual invocation must include `Authorization: Bearer <CRON_SECRET>`; requests without it get `401`.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit, component and API route tests (`scripts/run-tests.mjs`) |
| `npm run test:coverage` | Run the unit/component/API suite with c8 coverage thresholds and `coverage/` reports |
| `npm run test:e2e` | Run Playwright E2E against the production build with the local mock Supabase |
| `npm run test:e2e:cross-browser` | Run Firefox and WebKit `@cross-browser` journeys |
| `npm run test:e2e:visual` | Run visual regression snapshots (missing baselines only) |
| `npm run verify:content` | Verify lessons and practice exercises data |
| `npm run verify:projects` | Verify project bundler, proof analyzer, templates and seeded projects (live kernel check requires `LEAN_RUNNER_URL` + `LEAN_RUNNER_SECRET`) |
| `npm run verify:hybrid` | Verify signature guard, output adapter, hybrid fallback and rate limiter (live runner checks skipped unless configured; health probe requires `VERIFY_LIVE_RUNNER=1`) |

Typecheck with `npx next typegen && npx tsc --noEmit` (Next.js generates route/layout types under `.next/`).

## Project structure

```text
src/
  app/                  Next.js App Router routes (marketing, auth, app pages, API routes, metadata routes)
  components/           UI and feature components (community, projects, practice, landing, auth, ui)
  engine/               Progress store/sync, lesson runner, schema
  lib/                  Supabase clients, Lean runner/guard/adapter, project helpers, AI, auth route guard
  data/                 Static copy, curriculum/exercise metadata, landing content
scripts/                Test runner, content/Lean verification and chunk guard scripts
supabase/
  migrations/           Ordered SQL schema + RPC migrations
  tests/                pgTAP database tests
tests/                  Node test-runner unit, component, hook and API route tests
e2e/                    Playwright specs, fixtures and in-memory mock Supabase
```

## Testing

See [TESTING.md](TESTING.md) for the testing layers, commands, coverage thresholds, feature-to-test matrix, mock fixtures/failure injection, screenshot workflow and environment limitations.

```bash
npm test                 # unit, component, hook and API route tests
npm run test:coverage    # with coverage thresholds and reports
npm run test:e2e         # Playwright against the production build + mock Supabase
npm run verify:chunks    # ensure KaTeX stays lazy on math-free list pages (after a build)
```

## CI

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`:

- **verify**: installs dependencies, generates Next.js route types, typechecks, lints, runs `npm run test:coverage` (uploads `coverage/`), and runs `verify:content`, `verify:projects`, and `verify:hybrid`.
- **e2e**: installs Chromium/Firefox/WebKit with dependencies, runs Playwright against the production build with mock env only (Chromium all specs, Firefox/WebKit `@cross-browser`, mobile Chromium `@mobile`), runs `verify:chunks`, and uploads `playwright-report/` and `test-results/` artifacts.
- **visual**: runs `visual.spec.ts` on Linux with the documented font tolerance and uploads artifacts.

No secrets or live Supabase/Lean services are required. See [TESTING.md](TESTING.md#ci-jobs-and-required-checks) for recommended required checks.
