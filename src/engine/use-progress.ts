"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { readGuestPractice } from "@/engine/practice-storage";
import {
  applyLessonCompletion,
  DEFAULT_LESSON_XP,
  DEFAULT_PROGRESS,
  getActiveLessonSlug,
  getEffectiveStreak,
  GUEST_PLACEMENT_STORAGE_KEY,
  isLessonCompletedInProgress,
  isLessonMasteredInProgress,
  isLessonUnlockedInProgress,
  PROGRESS_STORAGE_KEY,
  readGuestPlacementFromStorage,
  readProgressFromStorage,
  writeGuestPlacementToStorage,
  writeProgressToStorage,
  type CompleteLessonResult,
  type ProgressData,
} from "@/engine/progress-store";
import {
  clearSyncedGuestData,
  fetchRemoteProgress,
  persistLessonCompletionViaRpc,
  syncProgressOnLogin,
} from "@/engine/progress-sync";
import { clearAppCachePrefix } from "@/lib/app-cache";
import { createClient } from "@/lib/supabase/client";

interface ProgressStoreState {
  readonly data: ProgressData;
  readonly syncedUserId: string | null;
  readonly guestPlacementSlug: string | null;
}

const SERVER_STORE_SNAPSHOT: ProgressStoreState = {
  data: DEFAULT_PROGRESS,
  syncedUserId: null,
  guestPlacementSlug: null,
};

const listeners = new Set<() => void>();
let storeSnapshot: ProgressStoreState | null = null;
let inFlightSyncUserId: string | null = null;

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setProgressStore(next: ProgressStoreState): void {
  storeSnapshot = next;
  emitChange();
}

function getClientSnapshot(): ProgressStoreState {
  if (storeSnapshot === null) {
    storeSnapshot = {
      data: readProgressFromStorage(),
      syncedUserId: null,
      guestPlacementSlug: readGuestPlacementFromStorage(),
    };
  }
  return storeSnapshot;
}

function getServerSnapshot(): ProgressStoreState {
  return SERVER_STORE_SNAPSHOT;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);

  function handleStorage(event: StorageEvent): void {
    const current = getClientSnapshot();
    if (event.key === GUEST_PLACEMENT_STORAGE_KEY) {
      setProgressStore({
        ...current,
        guestPlacementSlug: readGuestPlacementFromStorage(),
      });
      return;
    }
    if (current.syncedUserId !== null) return;
    if (event.key === null || event.key === PROGRESS_STORAGE_KEY) {
      setProgressStore({
        data: readProgressFromStorage(),
        syncedUserId: null,
        guestPlacementSlug: readGuestPlacementFromStorage(),
      });
    }
  }

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function subscribeNoop(): () => void {
  return () => {};
}

function getClientMounted(): boolean {
  return true;
}

function getServerMounted(): boolean {
  return false;
}

export function useProgress(orderedPlayableSlugs?: readonly string[]) {
  const {
    user,
    loading: authLoading,
    verified: authVerified,
    profileLoaded,
    placementLessonSlug,
    setPlacementLessonSlugLocal,
  } = useAuth();

  const clientMounted = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted
  );

  const store = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      if (storeSnapshot && storeSnapshot.syncedUserId !== null) {
        inFlightSyncUserId = null;
        setProgressStore({
          data: readProgressFromStorage(),
          syncedUserId: null,
          guestPlacementSlug: readGuestPlacementFromStorage(),
        });
      }
      return;
    }

    if (
      storeSnapshot?.syncedUserId === user.id ||
      inFlightSyncUserId === user.id
    ) {
      return;
    }

    const userId = user.id;
    inFlightSyncUserId = userId;
    const guestProgress = readProgressFromStorage();
    const guestPractice = readGuestPractice();
    const guestPlacement = readGuestPlacementFromStorage();
    const supabase = createClient();

    void syncProgressOnLogin(
      supabase,
      userId,
      guestProgress,
      guestPractice,
      guestPlacement
    )
      .then((syncResult) => {
        if (inFlightSyncUserId !== userId) return;
        inFlightSyncUserId = null;
        const { progress: merged, syncedPlacementSlug } = syncResult;

        if (syncedPlacementSlug) {
          setPlacementLessonSlugLocal(syncedPlacementSlug);
          writeGuestPlacementToStorage(null);
        }

        const { clearedProgress, clearedPractice } = clearSyncedGuestData(
          syncResult,
          guestProgress,
          guestPractice
        );
        if (clearedPractice) {
          clearAppCachePrefix("practice:");
        }
        if (clearedProgress || clearedPractice) {
          clearAppCachePrefix("leaderboard:");
        }
        if (!syncResult.lessonsSynced || !syncResult.practiceSynced) {
          console.error(
            "[useProgress] guest data sync incomplete; retained guest data for retry"
          );
        }

        setProgressStore({
          data: merged,
          syncedUserId: userId,
          guestPlacementSlug: readGuestPlacementFromStorage(),
        });
      })
      .catch(() => {
        if (inFlightSyncUserId === userId) {
          inFlightSyncUserId = null;
          setProgressStore({
            ...getClientSnapshot(),
            syncedUserId: userId,
          });
        }
      });
  }, [user, authLoading, setPlacementLessonSlugLocal]);

  const refreshRemoteProgress = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      const remote = await fetchRemoteProgress(createClient(), user.id);
      setProgressStore({
        ...getClientSnapshot(),
        data: remote,
        syncedUserId: user.id,
      });
    } catch {
      // Keep current cached snapshot if network fails.
    }
  }, [user]);

  const completeLesson = useCallback(
    (slug: string, xpReward: number = DEFAULT_LESSON_XP): CompleteLessonResult => {
      const currentSnapshot = getClientSnapshot();
      const current = currentSnapshot.data;

      if (user) {
        const isFirstCompletion = !isLessonCompletedInProgress(current, slug);
        const optimisticResult = applyLessonCompletion(
          current,
          slug,
          isFirstCompletion ? xpReward : 0
        );
        const alignedNext: ProgressData = {
          ...optimisticResult.next,
          xp: isFirstCompletion ? current.xp + xpReward : current.xp,
        };
        const previousSnapshot = currentSnapshot;
        setProgressStore({
          ...currentSnapshot,
          data: alignedNext,
          syncedUserId: user.id,
        });

        const userId = user.id;
        const supabase = createClient();
        const persisted = persistLessonCompletionViaRpc(supabase, slug)
          .then(() => {
            clearAppCachePrefix("leaderboard:");
            return refreshRemoteProgress();
          })
          .then(() => true)
          .catch((error: unknown) => {
            console.error("[useProgress] complete_lesson persistence failed:", error);
            const latest = getClientSnapshot();
            if (latest.syncedUserId === userId && latest.data === alignedNext) {
              setProgressStore(previousSnapshot);
            }
            return false;
          });

        return {
          next: alignedNext,
          xpEarned: isFirstCompletion ? xpReward : 0,
          isFirstCompletion,
          persisted,
        };
      }

      const result = applyLessonCompletion(current, slug, xpReward);
      setProgressStore({
        ...currentSnapshot,
        data: result.next,
        syncedUserId: null,
      });
      writeProgressToStorage(result.next);
      return result;
    },
    [user, refreshRemoteProgress]
  );

  const unlockViaUnitExam = useCallback(
    async (targetSlug: string, gatingExamSlug?: string): Promise<boolean> => {
      const normalized = targetSlug.trim();
      if (!normalized) return false;

      if (user) {
        const supabase = createClient();
        if (gatingExamSlug) {
          try {
            await persistLessonCompletionViaRpc(supabase, gatingExamSlug);
          } catch (error) {
            console.error("[useProgress] gating exam completion failed:", error);
          }
        }
        const { data, error } = await supabase.rpc("unlock_via_unit_exam", {
          p_target_lesson_slug: normalized,
        });
        if (error) {
          console.error("[useProgress] unlock_via_unit_exam failed:", error);
          return false;
        }
        setPlacementLessonSlugLocal(data || normalized);
        return true;
      }

      const currentSnapshot = getClientSnapshot();
      const prevIdx =
        currentSnapshot.guestPlacementSlug && orderedPlayableSlugs
          ? orderedPlayableSlugs.indexOf(currentSnapshot.guestPlacementSlug)
          : -1;
      const nextIdx = orderedPlayableSlugs
        ? orderedPlayableSlugs.indexOf(normalized)
        : -1;
      const chosen =
        prevIdx !== -1 && (nextIdx === -1 || prevIdx >= nextIdx)
          ? currentSnapshot.guestPlacementSlug
          : normalized;

      writeGuestPlacementToStorage(chosen);
      setProgressStore({
        ...currentSnapshot,
        guestPlacementSlug: chosen,
      });
      return true;
    },
    [user, orderedPlayableSlugs, setPlacementLessonSlugLocal]
  );

  const progress = store.data;
  const effectivePlacementSlug = user
    ? placementLessonSlug
    : store.guestPlacementSlug;

  const isLessonCompleted = useCallback(
    (slug: string): boolean => isLessonCompletedInProgress(progress, slug),
    [progress]
  );

  const isLessonMastered = useCallback(
    (slug: string): boolean =>
      isLessonMasteredInProgress(
        progress,
        slug,
        orderedPlayableSlugs ?? [],
        effectivePlacementSlug
      ),
    [progress, orderedPlayableSlugs, effectivePlacementSlug]
  );

  const isLessonUnlocked = useCallback(
    (slug: string): boolean =>
      isLessonUnlockedInProgress(
        progress,
        slug,
        orderedPlayableSlugs ?? [],
        effectivePlacementSlug
      ),
    [progress, orderedPlayableSlugs, effectivePlacementSlug]
  );

  const resetProgress = useCallback((): void => {
    const currentSnapshot = getClientSnapshot();
    if (!user) {
      writeProgressToStorage(DEFAULT_PROGRESS);
      writeGuestPlacementToStorage(null);
    }
    setProgressStore({
      data: DEFAULT_PROGRESS,
      syncedUserId: user ? user.id : null,
      guestPlacementSlug: user ? currentSnapshot.guestPlacementSlug : null,
    });
  }, [user]);

  const effectiveStreak = getEffectiveStreak(progress);
  const completedCount = orderedPlayableSlugs
    ? orderedPlayableSlugs.filter((slug) =>
        isLessonCompletedInProgress(progress, slug)
      ).length
    : Object.keys(progress.completedLessons).length;
  const masteredCount = orderedPlayableSlugs
    ? orderedPlayableSlugs.filter((slug) =>
        isLessonMasteredInProgress(
          progress,
          slug,
          orderedPlayableSlugs,
          effectivePlacementSlug
        )
      ).length
    : completedCount;
  const activeLessonSlug = getActiveLessonSlug(
    progress,
    orderedPlayableSlugs ?? [],
    effectivePlacementSlug
  );
  const isHydrated =
    clientMounted &&
    !authLoading &&
    authVerified &&
    (!user || (profileLoaded && store.syncedUserId === user.id));

  return {
    progress,
    effectiveStreak,
    completedCount,
    masteredCount,
    activeLessonSlug,
    placementLessonSlug: effectivePlacementSlug,
    isHydrated,
    completeLesson,
    unlockViaUnitExam,
    isLessonCompleted,
    isLessonMastered,
    isLessonUnlocked,
    resetProgress,
    refreshRemoteProgress,
  };
}
