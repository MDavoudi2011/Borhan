import type { SupabaseClient } from "@supabase/supabase-js";
import type { GuestPracticeState } from "@/engine/practice-storage";
import {
  DEFAULT_PROGRESS,
  type CompletedLessonRecord,
  type ProgressData,
} from "@/engine/progress-store";
import type { Database } from "@/lib/supabase/types";

export interface LessonRpcOutcome {
  readonly newlyCompleted: boolean;
  readonly xpAwarded: number;
}

export interface LoginSyncResult {
  readonly progress: ProgressData;
  readonly syncedPlacementSlug: string | null;
}

export async function fetchRemoteProgress(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<ProgressData> {
  const [profileRes, completionsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("xp, streak, last_active_date")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("lesson_completions")
      .select("lesson_slug, completed_at")
      .eq("user_id", userId),
  ]);

  const queryError = profileRes.error ?? completionsRes.error;
  if (queryError) {
    console.error("[progress-sync] fetchRemoteProgress failed:", queryError);
    throw new Error("Failed to fetch remote progress", { cause: queryError });
  }

  const completedLessons: Record<string, CompletedLessonRecord> = {};
  for (const row of completionsRes.data ?? []) {
    completedLessons[row.lesson_slug] = {
      completedAt: row.completed_at,
      completionsCount: 1,
    };
  }

  return {
    version: 1,
    completedLessons,
    xp: profileRes.data?.xp ?? DEFAULT_PROGRESS.xp,
    streak: profileRes.data?.streak ?? DEFAULT_PROGRESS.streak,
    lastActiveDate: profileRes.data?.last_active_date ?? null,
  };
}

export async function syncProgressOnLogin(
  supabase: SupabaseClient<Database>,
  userId: string,
  guestProgress: ProgressData,
  guestPractice?: GuestPracticeState,
  guestPlacementSlug?: string | null
): Promise<LoginSyncResult> {
  const guestSlugs = Object.keys(guestProgress.completedLessons);
  const guestSyncBatchSize = 10;

  for (let i = 0; i < guestSlugs.length; i += guestSyncBatchSize) {
    await supabase.rpc("sync_guest_lessons", {
      p_lesson_slugs: guestSlugs.slice(i, i + guestSyncBatchSize),
    });
  }

  if (guestPractice) {
    const practiceOps: PromiseLike<unknown>[] = [
      ...guestPractice.dailyIds.map((challengeId) =>
        supabase.rpc("complete_daily_challenge", {
          p_challenge_id: challengeId,
        })
      ),
      ...guestPractice.exerciseIds.map((exerciseId) =>
        supabase.rpc("complete_practice_exercise", {
          p_exercise_id: exerciseId,
        })
      ),
    ];
    if (practiceOps.length > 0) {
      await Promise.allSettled(practiceOps);
    }
  }

  let syncedPlacementSlug: string | null = null;
  if (guestPlacementSlug) {
    const { data, error } = await supabase.rpc("unlock_via_unit_exam", {
      p_target_lesson_slug: guestPlacementSlug,
    });
    if (!error && data) {
      syncedPlacementSlug = data;
    }
  }

  const progress = await fetchRemoteProgress(supabase, userId);
  return { progress, syncedPlacementSlug };
}

export async function persistLessonCompletionViaRpc(
  supabase: SupabaseClient<Database>,
  slug: string
): Promise<LessonRpcOutcome> {
  const { data, error } = await supabase.rpc("complete_lesson", {
    p_lesson_slug: slug,
  });

  if (error) {
    console.error("[progress-sync] complete_lesson RPC failed:", error);
    throw new Error("Failed to persist lesson completion", { cause: error });
  }

  const row = data?.[0];
  return {
    newlyCompleted: Boolean(row?.newly_completed),
    xpAwarded: row?.xp_awarded ?? 0,
  };
}
