import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_PROGRESS,
  mergeGuestAndRemoteProgress,
  type CompletedLessonRecord,
  type ProgressData,
} from "@/engine/progress-store";
import type { Database } from "@/lib/supabase/types";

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
  const remote = await fetchRemoteProgress(supabase, userId);
  const { merged, newCompletions, needsProfileSync } =
    mergeGuestAndRemoteProgress(guestProgress, remote);

  const tasks: PromiseLike<unknown>[] = [];

  if (newCompletions.length > 0) {
    tasks.push(
      supabase.from("lesson_completions").upsert(
        newCompletions.map((item) => ({
          user_id: userId,
          lesson_slug: item.slug,
          completed_at: item.completedAt,
        })),
        { onConflict: "user_id,lesson_slug", ignoreDuplicates: true }
      )
    );
  }

  if (needsProfileSync) {
    tasks.push(
      supabase.from("profiles").upsert(
        {
          id: userId,
          xp: merged.xp,
          streak: merged.streak,
          last_active_date: merged.lastActiveDate,
        },
        { onConflict: "id" }
      )
    );
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }

  return merged;
}

export async function persistLessonCompletionToSupabase(
  supabase: SupabaseClient<Database>,
  userId: string,
  slug: string,
  nextProgress: ProgressData
): Promise<void> {
  const completedAt =
    nextProgress.completedLessons[slug]?.completedAt ??
    new Date().toISOString();

  await Promise.all([
    supabase.from("lesson_completions").upsert(
      {
        user_id: userId,
        lesson_slug: slug,
        completed_at: completedAt,
      },
      { onConflict: "user_id,lesson_slug" }
    ),
    supabase.from("profiles").upsert(
      {
        id: userId,
        xp: nextProgress.xp,
        streak: nextProgress.streak,
        last_active_date: nextProgress.lastActiveDate,
      },
      { onConflict: "id" }
    ),
  ]);
}

