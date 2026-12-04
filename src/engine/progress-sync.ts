import type { SupabaseClient } from "@supabase/supabase-js";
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
  guestProgress: ProgressData
): Promise<ProgressData> {
  const guestSlugs = Object.keys(guestProgress.completedLessons);

  if (guestSlugs.length > 0) {
    await supabase.rpc("sync_guest_lessons", {
      p_lesson_slugs: guestSlugs,
    });
  }

  return fetchRemoteProgress(supabase, userId);
}

export async function persistLessonCompletionViaRpc(
  supabase: SupabaseClient<Database>,
  slug: string
): Promise<LessonRpcOutcome> {
  const { data, error } = await supabase.rpc("complete_lesson", {
    p_lesson_slug: slug,
  });

  if (error) {
    return { newlyCompleted: false, xpAwarded: 0 };
  }

  const row = data?.[0];
  return {
    newlyCompleted: Boolean(row?.newly_completed),
    xpAwarded: row?.xp_awarded ?? 0,
  };
}
