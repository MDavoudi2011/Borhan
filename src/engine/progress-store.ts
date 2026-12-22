import { z } from "zod";
import {
  getTehranDateString,
  getTehranPreviousDateString,
} from "@/lib/date";

export const PROGRESS_STORAGE_KEY = "borhan_progress_v1";
export const GUEST_PLACEMENT_STORAGE_KEY = "borhan_guest_placement_v1";
export const DEFAULT_LESSON_XP = 25;
export const LESSON_REVIEW_XP = 5;

const CompletedLessonRecordSchema = z.object({
  completedAt: z.string().min(1),
  completionsCount: z.number().int().positive(),
});

export const ProgressDataSchema = z.object({
  version: z.literal(1),
  completedLessons: z.record(z.string(), CompletedLessonRecordSchema),
  xp: z.number().int().nonnegative(),
  streak: z.number().int().nonnegative(),
  lastActiveDate: z.string().nullable(),
});

export type CompletedLessonRecord = z.infer<typeof CompletedLessonRecordSchema>;
export type ProgressData = z.infer<typeof ProgressDataSchema>;

export interface CompleteLessonResult {
  readonly next: ProgressData;
  readonly xpEarned: number;
  readonly isFirstCompletion: boolean;
  /** Resolves false when remote persistence failed and the optimistic state was rolled back. */
  readonly persisted?: Promise<boolean>;
}

export const DEFAULT_PROGRESS: ProgressData = {
  version: 1,
  completedLessons: {},
  xp: 0,
  streak: 0,
  lastActiveDate: null,
};

export function getLocalDateKey(date: Date = new Date()): string {
  return getTehranDateString(date);
}

function getPreviousDateKey(today: Date = new Date()): string {
  return getTehranPreviousDateString(today);
}

export function parseStoredProgress(raw: string | null): ProgressData {
  if (!raw) return DEFAULT_PROGRESS;
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = ProgressDataSchema.safeParse(parsed);
    return result.success ? result.data : DEFAULT_PROGRESS;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function readProgressFromStorage(): ProgressData {
  if (typeof window === "undefined") return DEFAULT_PROGRESS;
  try {
    return parseStoredProgress(
      window.localStorage.getItem(PROGRESS_STORAGE_KEY)
    );
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function writeProgressToStorage(data: ProgressData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function clearProgressFromStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Ignore storage errors safely.
  }
}

export function readGuestPlacementFromStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage
      .getItem(GUEST_PLACEMENT_STORAGE_KEY)
      ?.trim();
    return raw ? raw : null;
  } catch {
    return null;
  }
}

export function writeGuestPlacementToStorage(slug: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (slug) {
      window.localStorage.setItem(GUEST_PLACEMENT_STORAGE_KEY, slug);
    } else {
      window.localStorage.removeItem(GUEST_PLACEMENT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function hasProgressData(progress: ProgressData): boolean {
  return (
    Object.keys(progress.completedLessons).length > 0 ||
    progress.xp > 0 ||
    progress.streak > 0
  );
}

export function getEffectiveStreak(
  progress: ProgressData,
  now?: Date
): number {
  if (!progress.lastActiveDate || progress.streak === 0) return 0;
  const referenceDate = now ?? new Date();
  const todayKey = getLocalDateKey(referenceDate);
  const yesterdayKey = getPreviousDateKey(referenceDate);
  if (
    progress.lastActiveDate === todayKey ||
    progress.lastActiveDate === yesterdayKey
  ) {
    return progress.streak;
  }
  return 0;
}

export function isLessonCompletedInProgress(
  progress: ProgressData,
  slug: string
): boolean {
  return Object.prototype.hasOwnProperty.call(progress.completedLessons, slug);
}

export function isLessonMasteredInProgress(
  progress: ProgressData,
  slug: string,
  orderedPlayableSlugs: readonly string[],
  placementLessonSlug?: string | null
): boolean {
  if (isLessonCompletedInProgress(progress, slug)) return true;
  if (!placementLessonSlug) return false;
  const index = orderedPlayableSlugs.indexOf(slug);
  const placementIndex = orderedPlayableSlugs.indexOf(placementLessonSlug);
  return index !== -1 && placementIndex !== -1 && index < placementIndex;
}

export function isLessonUnlockedInProgress(
  progress: ProgressData,
  slug: string,
  orderedPlayableSlugs: readonly string[],
  placementLessonSlug?: string | null
): boolean {
  const index = orderedPlayableSlugs.indexOf(slug);
  if (index === -1) return false;
  if (index === 0) return true;
  if (isLessonCompletedInProgress(progress, slug)) return true;
  if (isLessonCompletedInProgress(progress, orderedPlayableSlugs[index - 1])) {
    return true;
  }
  if (placementLessonSlug) {
    const placementIndex = orderedPlayableSlugs.indexOf(placementLessonSlug);
    if (placementIndex !== -1 && index <= placementIndex) {
      return true;
    }
  }
  return false;
}

export function resolveJumpTargetSlug(
  currentSlug: string,
  rawJumpTo: string | null | undefined,
  orderedPlayableSlugs: readonly string[]
): string | null {
  const candidate = rawJumpTo?.trim() ?? "";
  if (!/^[a-z0-9-]+$/.test(candidate)) return null;
  const currentIndex = orderedPlayableSlugs.indexOf(currentSlug);
  const targetIndex = orderedPlayableSlugs.indexOf(candidate);
  if (currentIndex === -1 || targetIndex === -1 || targetIndex <= currentIndex) {
    return null;
  }
  return candidate;
}

export type GuestPlacementUnlockResult =
  | { readonly ok: false }
  | {
      readonly ok: true;
      readonly placementSlug: string;
      readonly changed: boolean;
    };

export function resolveGuestPlacementUnlock(
  currentPlacementSlug: string | null,
  targetSlug: string,
  orderedPlayableSlugs: readonly string[]
): GuestPlacementUnlockResult {
  if (orderedPlayableSlugs.length === 0) return { ok: false };
  const targetIndex = orderedPlayableSlugs.indexOf(targetSlug);
  if (targetIndex === -1) return { ok: false };

  if (!currentPlacementSlug) {
    return { ok: true, placementSlug: targetSlug, changed: true };
  }

  const currentIndex = orderedPlayableSlugs.indexOf(currentPlacementSlug);
  if (currentIndex === -1) return { ok: false };
  if (currentIndex >= targetIndex) {
    return { ok: true, placementSlug: currentPlacementSlug, changed: false };
  }
  return { ok: true, placementSlug: targetSlug, changed: true };
}

export function getActiveLessonSlug(
  progress: ProgressData,
  orderedPlayableSlugs: readonly string[],
  placementLessonSlug?: string | null
): string | null {
  if (orderedPlayableSlugs.length === 0) return null;

  // Always highlight the furthest unlocked uncompleted lesson as the learner's
  // active frontier (respecting placement unlocks as well as normal progression).
  for (let i = orderedPlayableSlugs.length - 1; i >= 0; i--) {
    const slug = orderedPlayableSlugs[i];
    if (
      isLessonUnlockedInProgress(
        progress,
        slug,
        orderedPlayableSlugs,
        placementLessonSlug
      ) &&
      !isLessonCompletedInProgress(progress, slug)
    ) {
      return slug;
    }
  }

  return null;
}

export function applyLessonCompletion(
  current: ProgressData,
  slug: string,
  xpReward: number = DEFAULT_LESSON_XP,
  now: Date = new Date()
): CompleteLessonResult {
  const existing = current.completedLessons[slug];
  const isFirstCompletion = !existing;
  const xpEarned = isFirstCompletion ? xpReward : LESSON_REVIEW_XP;

  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getPreviousDateKey(now);

  let nextStreak = 1;
  if (current.lastActiveDate === todayKey) {
    nextStreak = Math.max(1, current.streak);
  } else if (current.lastActiveDate === yesterdayKey) {
    nextStreak = current.streak + 1;
  }

  const next: ProgressData = {
    version: 1,
    completedLessons: {
      ...current.completedLessons,
      [slug]: {
        completedAt: now.toISOString(),
        completionsCount: (existing?.completionsCount ?? 0) + 1,
      },
    },
    xp: current.xp + xpEarned,
    streak: nextStreak,
    lastActiveDate: todayKey,
  };

  return { next, xpEarned, isFirstCompletion };
}
