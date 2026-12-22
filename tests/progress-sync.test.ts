import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  clearSyncedGuestData,
  fetchRemoteProgress,
  persistLessonCompletionViaRpc,
  syncProgressOnLogin,
} from "@/engine/progress-sync";
import type { GuestPracticeState } from "@/engine/practice-storage";
import { DEFAULT_PROGRESS, type ProgressData } from "@/engine/progress-store";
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

interface FakeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function createFakeStorage(): FakeStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function createSyncMockSupabase(options: {
  failLessons: boolean;
  failPractice: boolean;
  profile: QueryResult;
  completions: QueryResult;
}): SupabaseClient<Database> {
  return {
    from(table: string) {
      const result = table === "profiles" ? options.profile : options.completions;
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
    rpc(name: string) {
      if (name === "sync_guest_lessons") {
        return Promise.resolve(
          options.failLessons
            ? { data: null, error: { message: "sync failed" } }
            : { data: 25, error: null }
        );
      }
      if (name === "complete_daily_challenge" || name === "complete_practice_exercise") {
        return Promise.resolve(
          options.failPractice
            ? { data: null, error: { message: "practice failed" } }
            : { data: null, error: null }
        );
      }
      return Promise.resolve({ data: null, error: null });
    },
  } as unknown as SupabaseClient<Database>;
}

async function withFakeStorage<T>(
  run: (storage: FakeStorage) => Promise<T>
): Promise<T> {
  const storage = createFakeStorage();
  const globalWithWindow = globalThis as { window?: unknown };
  const previous = globalWithWindow.window;
  globalWithWindow.window = { localStorage: storage };
  try {
    return await run(storage);
  } finally {
    if (previous === undefined) {
      delete globalWithWindow.window;
    } else {
      globalWithWindow.window = previous;
    }
  }
}

const guestProgress: ProgressData = {
  ...DEFAULT_PROGRESS,
  completedLessons: {
    l1: { completedAt: "2026-06-01T10:00:00Z", completionsCount: 1 },
  },
  xp: 25,
  streak: 1,
  lastActiveDate: "2026-06-01",
};
const guestPractice: GuestPracticeState = {
  version: 1,
  dailyIds: ["d1"],
  exerciseIds: ["e1"],
};

describe("syncProgressOnLogin guest cleanup", () => {
  it("retains guest localStorage when sync RPCs fail", async () => {
    await withFakeStorage(async (storage) => {
      storage.setItem("borhan_progress_v1", JSON.stringify(guestProgress));
      storage.setItem("borhan_practice_guest_v1", JSON.stringify(guestPractice));
      const supabase = createSyncMockSupabase({
        failLessons: true,
        failPractice: true,
        profile: { data: { xp: 0, streak: 0, last_active_date: null }, error: null },
        completions: { data: [], error: null },
      });

      const result = await syncProgressOnLogin(
        supabase,
        "user-1",
        guestProgress,
        guestPractice,
        null
      );
      assert.equal(result.lessonsSynced, false);
      assert.equal(result.practiceSynced, false);

      const cleanup = clearSyncedGuestData(result, guestProgress, guestPractice);
      assert.equal(cleanup.clearedProgress, false);
      assert.equal(cleanup.clearedPractice, false);
      assert.ok(storage.getItem("borhan_progress_v1"));
      assert.ok(storage.getItem("borhan_practice_guest_v1"));
    });
  });

  it("clears guest localStorage when all sync RPCs succeed", async () => {
    await withFakeStorage(async (storage) => {
      storage.setItem("borhan_progress_v1", JSON.stringify(guestProgress));
      storage.setItem("borhan_practice_guest_v1", JSON.stringify(guestPractice));
      const supabase = createSyncMockSupabase({
        failLessons: false,
        failPractice: false,
        profile: { data: { xp: 25, streak: 1, last_active_date: "2026-06-01" }, error: null },
        completions: {
          data: [{ lesson_slug: "l1", completed_at: "2026-06-01T10:00:00Z" }],
          error: null,
        },
      });

      const result = await syncProgressOnLogin(
        supabase,
        "user-1",
        guestProgress,
        guestPractice,
        null
      );
      assert.equal(result.lessonsSynced, true);
      assert.equal(result.practiceSynced, true);

      const cleanup = clearSyncedGuestData(result, guestProgress, guestPractice);
      assert.equal(cleanup.clearedProgress, true);
      assert.equal(cleanup.clearedPractice, true);
      assert.equal(storage.getItem("borhan_progress_v1"), null);
      assert.equal(storage.getItem("borhan_practice_guest_v1"), null);
    });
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
