# Zero-Downtime Database & Content Migrations

## Atomic Upsert-Only Content Updates
- Whenever authoring or updating SQL migrations for `public.units`, `public.lessons`, `public.practice_exercises`, or `public.daily_challenges`, **ALWAYS** wrap the migration in a single transaction (`begin; ... commit;`) using **`insert into ... on conflict (slug) do update set ...`** (or `on conflict (challenge_date) do update`).
- **NEVER** execute `delete from ...` followed by `insert into ...` on live content tables, so production users never encounter empty tables or missing slugs mid-migration.
- Only deactivate obsolete rows explicitly with `is_published = false` (or an explicit targeted cleanup after upserts succeed inside the same transaction).

## Per-Row Resilient Parsing
- Every server or client loader reading DB rows (`units`, `lessons`, `practice_exercises`, `daily_challenges`) must validate each row (and each lesson step) individually with Zod `.safeParse(...)`, log invalid rows with `console.error`, and skip/fallback cleanly rather than throwing an unhandled error or rejecting an entire page.
- Never cache transient DB/network errors inside `"use cache"` boundaries; throw inside the cached inner function and catch at the caller to surface a calm Persian retry card instead of a false `404`.

