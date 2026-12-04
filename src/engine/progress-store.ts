import { z } from "zod";

export const PROGRESS_STORAGE_KEY = "borhan_progress_v1";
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
}

export const DEFAULT_PROGRESS: ProgressData = {
  version: 1,
  completedLessons: {},
  xp: 0,
  streak: 0,
  lastActiveDate: null,
};

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getPreviousDateKey(today: Date = new Date()): string {
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  return getLocalDateKey(yesterday);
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

export function getActiveLessonSlug(
  progress: ProgressData,
  orderedPlayableSlugs: readonly string[],
  placementLessonSlug?: string | null
): string | null {
  if (orderedPlayableSlugs.length === 0) return null;

  const placementIdx = placementLessonSlug
    ? orderedPlayableSlugs.indexOf(placementLessonSlug)
    : -1;
  const startIdx = placementIdx >= 0 ? placementIdx : 0;

  for (let i = startIdx; i < orderedPlayableSlugs.length; i++) {
    if (!isLessonCompletedInProgress(progress, orderedPlayableSlugs[i])) {
      return orderedPlayableSlugs[i];
    }
  }

  for (let i = 0; i < startIdx; i++) {
    if (!isLessonCompletedInProgress(progress, orderedPlayableSlugs[i])) {
      return orderedPlayableSlugs[i];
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
