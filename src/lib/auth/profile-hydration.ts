import type { ProfileRole } from "@/lib/supabase/types";

export interface ProfileRowForHydration {
  readonly display_name: string | null;
  readonly avatar_url: string | null;
  readonly onboarding_completed: boolean | null;
  readonly skill_level: number | null;
  readonly placement_lesson_slug: string | null;
  readonly reputation: number | null;
  readonly role: string | null;
}

export interface ResolvedProfileSnapshot {
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
  readonly onboardingCompleted: boolean;
  readonly skillLevel: number;
  readonly placementLessonSlug: string | null;
  readonly reputation: number;
  readonly role: ProfileRole;
  readonly shouldUpsertMetadataAvatar: boolean;
}

export async function retryOnError<T>(
  run: () => PromiseLike<T>,
  hasError: (value: T) => boolean,
  attempts = 2
): Promise<T> {
  let result = await run();
  for (let attempt = 1; attempt < attempts && hasError(result); attempt += 1) {
    result = await run();
  }
  return result;
}

export function resolveProfileSnapshot(params: {
  readonly data: ProfileRowForHydration | null;
  readonly fallbackName: string | null;
  readonly metaAvatar: string | null;
  readonly avatarRemovalMarked: boolean;
}): ResolvedProfileSnapshot {
  const { data, fallbackName, metaAvatar, avatarRemovalMarked } = params;
  const profileAvatar = data?.avatar_url ?? null;
  const shouldUpsertMetadataAvatar =
    !profileAvatar && Boolean(metaAvatar) && !avatarRemovalMarked;

  return {
    displayName: data?.display_name || fallbackName,
    avatarUrl: shouldUpsertMetadataAvatar ? metaAvatar : profileAvatar,
    onboardingCompleted: data?.onboarding_completed ?? false,
    skillLevel: data?.skill_level ?? 1,
    placementLessonSlug: data?.placement_lesson_slug ?? null,
    reputation: data?.reputation ?? 0,
    role: data?.role === "admin" ? "admin" : "user",
    shouldUpsertMetadataAvatar,
  };
}
