import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  fetchRemoteProgress,
  persistLessonCompletionViaRpc,
} from "@/engine/progress-sync";
import type { Database } from "@/lib/supabase/types";

interface QueryResult {
  data: unknown;
  error: { message: string } | null;
}

function createMockSupabase(results: {
  profile: QueryResult;
  completions: QueryResult;
}): SupabaseClient<Database> {
  return {
    from(table: string) {
      const result = table === "profiles" ? results.profile : results.completions;
      const builder = {
        select: () => builder,
        eq: () => builder,
        maybeSingle: () => Promise.resolve(result),
        then: (
          resolve: (value: QueryResult) => void,
          reject?: (reason: unknown) => void
        ) => Promise.resolve(result).then(resolve, reject),
      };
      return builder;
    },
  } as unknown as SupabaseClient<Database>;
}

function createMockRpcSupabase(result: QueryResult): SupabaseClient<Database> {
  return {
    rpc: () => Promise.resolve(result),
  } as unknown as SupabaseClient<Database>;
}

describe("persistLessonCompletionViaRpc", () => {
  it("rejects when complete_lesson RPC errors", async () => {
    const supabase = createMockRpcSupabase({
      data: null,
      error: { message: "rate limited" },
    });
    await assert.rejects(persistLessonCompletionViaRpc(supabase, "l1"), {
      message: "Failed to persist lesson completion",
    });
  });

  it("maps the RPC result row", async () => {
    const supabase = createMockRpcSupabase({
      data: [{ newly_completed: true, xp_awarded: 25 }],
      error: null,
    });
    const outcome = await persistLessonCompletionViaRpc(supabase, "l1");
    assert.deepEqual(outcome, { newlyCompleted: true, xpAwarded: 25 });
  });
});

describe("fetchRemoteProgress", () => {
  it("rejects when the profiles query errors", async () => {
    const supabase = createMockSupabase({
      profile: { data: null, error: { message: "boom" } },
      completions: { data: [], error: null },
    });
    await assert.rejects(fetchRemoteProgress(supabase, "user-1"), {
      message: "Failed to fetch remote progress",
    });
  });

  it("rejects when the lesson_completions query errors", async () => {
    const supabase = createMockSupabase({
      profile: { data: { xp: 10, streak: 1, last_active_date: null }, error: null },
      completions: { data: null, error: { message: "rls" } },
    });
    await assert.rejects(fetchRemoteProgress(supabase, "user-1"), {
      message: "Failed to fetch remote progress",
    });
  });

  it("maps both successful queries into progress data", async () => {
    const supabase = createMockSupabase({
      profile: { data: { xp: 120, streak: 3, last_active_date: "2026-06-01" }, error: null },
      completions: {
        data: [{ lesson_slug: "l1", completed_at: "2026-06-01T10:00:00Z" }],
        error: null,
      },
    });
    const progress = await fetchRemoteProgress(supabase, "user-1");
    assert.equal(progress.xp, 120);
    assert.equal(progress.streak, 3);
    assert.equal(progress.lastActiveDate, "2026-06-01");
    assert.deepEqual(progress.completedLessons, {
      l1: { completedAt: "2026-06-01T10:00:00Z", completionsCount: 1 },
    });
  });
});
