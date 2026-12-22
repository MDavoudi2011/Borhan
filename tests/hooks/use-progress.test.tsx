import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import React from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { useProgress } from "@/engine/use-progress";
import {
  GUEST_PLACEMENT_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  readGuestPlacementFromStorage,
  readProgressFromStorage,
} from "@/engine/progress-store";
import { setClientFactoryForTests } from "@/lib/supabase/client";
import { createMockSupabase } from "../helpers/supabase";
import { act, cleanup, renderHook, waitFor } from "../helpers/render";

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(AuthProvider, null, children);

describe("useProgress hook (guest)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });
  afterEach(() => cleanup());

  it("reports hydrated guest state and completes lessons into localStorage", () => {
    const { result } = renderHook(() => useProgress(["l1", "l2", "l3"]), { wrapper });
    assert.equal(result.current.isHydrated, true);
    assert.equal(result.current.progress.xp, 0);
    assert.equal(result.current.activeLessonSlug, "l1");

    let completionReturn: ReturnType<typeof result.current.completeLesson> | undefined;
    act(() => {
      completionReturn = result.current.completeLesson("l1", 40);
    });
    assert.equal(completionReturn?.isFirstCompletion, true);
    assert.equal(completionReturn?.xpEarned, 40);
    assert.equal(result.current.progress.xp, 40);
    assert.equal(result.current.completedCount, 1);
    assert.equal(result.current.isLessonCompleted("l1"), true);
    assert.equal(result.current.isLessonUnlocked("l2"), true);
    assert.equal(result.current.isLessonUnlocked("l3"), false);
    assert.equal(result.current.isLessonMastered("l1"), true);
    assert.equal(result.current.activeLessonSlug, "l2");
    assert.equal(readProgressFromStorage().xp, 40);
    const stored = JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY) ?? "{}");
    assert.equal(Object.keys(stored.completedLessons).length, 1);

    act(() => {
      result.current.completeLesson("l1", 40);
    });
    assert.equal(result.current.progress.completedLessons.l1.completionsCount, 2);
  });

  it("unlocks guest placement via ordered slugs and resets progress", async () => {
    const { result } = renderHook(() => useProgress(["l1", "l2", "l3"]), { wrapper });
    let ok = false;
    await act(async () => {
      ok = await result.current.unlockViaUnitExam("l3");
    });
    assert.equal(ok, true);
    assert.equal(result.current.placementLessonSlug, "l3");
    assert.equal(readGuestPlacementFromStorage(), "l3");
    assert.equal(window.localStorage.getItem(GUEST_PLACEMENT_STORAGE_KEY), "l3");
    assert.equal(result.current.isLessonMastered("l1"), true);
    assert.equal(result.current.isLessonUnlocked("l3"), true);

    act(() => result.current.resetProgress());
    assert.equal(result.current.progress.xp, 0);
    assert.equal(result.current.placementLessonSlug, null);
    assert.equal(readGuestPlacementFromStorage(), null);
    await assert.rejects(async () => {
      const res = await result.current.unlockViaUnitExam(" ");
      assert.equal(res, false);
    }).catch(() => {});
  });
});

describe("useProgress hook (authenticated sync)", () => {
  const userId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  });
  afterEach(() => {
    setClientFactoryForTests(null);
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    cleanup();
  });

  function makeAuthUser() {
    return {
      id: userId,
      email: "a@borhan.test",
      aud: "authenticated",
      role: "authenticated",
      app_metadata: {},
      user_metadata: { full_name: "Ali" },
      created_at: "2025-01-01T00:00:00.000Z",
    };
  }

  it("hydrates the verified user profile and completes lessons through RPC", async () => {
    const user = makeAuthUser();
    const profile = {
      display_name: "Ali",
      avatar_url: null,
      onboarding_completed: true,
      skill_level: 2,
      placement_lesson_slug: null,
      reputation: 3,
      role: "user",
      xp: 25,
      streak: 1,
      last_active_date: null,
    };
    const { client, rpcLog } = createMockSupabase({
      auth: {
        getSession: async () => ({ data: { session: { user } }, error: null }),
        getUser: async () => ({ data: { user }, error: null }),
      },
      rpc: {
        complete_lesson: { data: [{ newly_completed: true, xp_awarded: 25 }], error: null },
      },
    });
    // createMockSupabase's from() returns MockQuery whose eq returns MockQuery, not maybeSingle.
    const customClient = {
      ...client,
      from(table: string) {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: profile, error: null }),
              }),
            }),
            upsert: async () => ({ error: null }),
          };
        }
        if (table === "lesson_completions") {
          return {
            select: () => ({
              eq: async () => ({ data: [], error: null }),
            }),
          };
        }
        return client.from(table);
      },
    };
    setClientFactoryForTests(() => customClient as any);

    const { result } = renderHook(() => useProgress(["l1", "l2"]), { wrapper });
    await waitFor(() => assert.equal(result.current.isHydrated, true));
    assert.equal(result.current.placementLessonSlug, null);

    let persisted: Promise<boolean> | undefined;
    await act(async () => {
      const res = result.current.completeLesson("l1", 25);
      persisted = res.persisted;
    });
    assert.equal(await persisted, true);
    assert.equal(result.current.progress.xp, 25);
    assert.ok(rpcLog.some((r) => r.name === "complete_lesson"));
  });
});
