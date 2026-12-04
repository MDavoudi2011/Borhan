"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  applyLessonCompletion,
  clearProgressFromStorage,
  DEFAULT_LESSON_XP,
  DEFAULT_PROGRESS,
  getActiveLessonSlug,
  getEffectiveStreak,
  hasProgressData,
  isLessonCompletedInProgress,
  isLessonUnlockedInProgress,
  PROGRESS_STORAGE_KEY,
  readProgressFromStorage,
  writeProgressToStorage,
  type CompleteLessonResult,
  type ProgressData,
} from "@/engine/progress-store";
import {
  fetchRemoteProgress,
  persistLessonCompletionViaRpc,
  syncProgressOnLogin,
} from "@/engine/progress-sync";
import { createClient } from "@/lib/supabase/client";

const listeners = new Set<() => void>();
let cachedSnapshot: ProgressData | null = null;
let syncedUserId: string | null = null;
let inFlightSyncUserId: string | null = null;

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setProgressSnapshot(next: ProgressData): void {
  cachedSnapshot = next;
  emitChange();
}

function getClientSnapshot(): ProgressData {
  if (cachedSnapshot === null) {
    cachedSnapshot = readProgressFromStorage();
  }
  return cachedSnapshot;
}

function getServerSnapshot(): ProgressData {
  return DEFAULT_PROGRESS;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);

  function handleStorage(event: StorageEvent): void {
    if (syncedUserId !== null) return;
    if (event.key === null || event.key === PROGRESS_STORAGE_KEY) {
      cachedSnapshot = readProgressFromStorage();
      callback();
    }
  }

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useProgress(orderedPlayableSlugs?: readonly string[]) {
  const {
    user,
    loading: authLoading,
    profileLoaded,
    placementLessonSlug,
  } = useAuth();
  const progress = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );
  const [syncedForUserId, setSyncedForUserId] = useState<string | null>(
    () => syncedUserId
  );

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      if (syncedUserId !== null) {
        syncedUserId = null;
        inFlightSyncUserId = null;
        setProgressSnapshot(readProgressFromStorage());
      }
      return;
    }

    if (syncedUserId === user.id || inFlightSyncUserId === user.id) {
      return;
    }

    const userId = user.id;
    inFlightSyncUserId = userId;
    const guestProgress = readProgressFromStorage();
    const supabase = createClient();

    void syncProgressOnLogin(supabase, userId, guestProgress)
      .then((merged) => {
        if (inFlightSyncUserId !== userId) return;
        syncedUserId = userId;
        inFlightSyncUserId = null;
        setSyncedForUserId(userId);
        setProgressSnapshot(merged);
        if (hasProgressData(guestProgress)) {
          clearProgressFromStorage();
        }
      })
      .catch(() => {
        if (inFlightSyncUserId === userId) {
          inFlightSyncUserId = null;
          setSyncedForUserId(userId);
        }
      });
  }, [user, authLoading]);

  const refreshRemoteProgress = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      const remote = await fetchRemoteProgress(createClient(), user.id);
      syncedUserId = user.id;
      setSyncedForUserId(user.id);
      setProgressSnapshot(remote);
    } catch {
      // Keep current cached snapshot if network fails.
    }
  }, [user]);

  const completeLesson = useCallback(
    (slug: string, xpReward: number = DEFAULT_LESSON_XP): CompleteLessonResult => {
      const current = getClientSnapshot();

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
        setProgressSnapshot(alignedNext);

        const supabase = createClient();
        void persistLessonCompletionViaRpc(supabase, slug)
          .then(() => refreshRemoteProgress())
          .catch(() => {});

        return {
          next: alignedNext,
          xpEarned: isFirstCompletion ? xpReward : 0,
          isFirstCompletion,
        };
      }

      const result = applyLessonCompletion(current, slug, xpReward);
      setProgressSnapshot(result.next);
      writeProgressToStorage(result.next);
      return result;
    },
    [user, refreshRemoteProgress]
  );

  const isLessonCompleted = useCallback(
    (slug: string): boolean => isLessonCompletedInProgress(progress, slug),
    [progress]
  );

  const isLessonUnlocked = useCallback(
    (slug: string): boolean =>
      isLessonUnlockedInProgress(
        progress,
        slug,
        orderedPlayableSlugs ?? [],
        placementLessonSlug
      ),
    [progress, orderedPlayableSlugs, placementLessonSlug]
  );

  const resetProgress = useCallback((): void => {
    setProgressSnapshot(DEFAULT_PROGRESS);
    if (!user) {
      writeProgressToStorage(DEFAULT_PROGRESS);
    }
  }, [user]);

  const effectiveStreak = getEffectiveStreak(progress);
  const completedCount = orderedPlayableSlugs
    ? orderedPlayableSlugs.filter((slug) =>
        isLessonCompletedInProgress(progress, slug)
      ).length
    : Object.keys(progress.completedLessons).length;
  const activeLessonSlug = getActiveLessonSlug(
    progress,
    orderedPlayableSlugs ?? [],
    placementLessonSlug
  );
  const isHydrated = !authLoading && (!user || (profileLoaded && syncedForUserId === user.id));

  return {
    progress,
    effectiveStreak,
    completedCount,
    activeLessonSlug,
    placementLessonSlug,
    isHydrated,
    completeLesson,
    isLessonCompleted,
    isLessonUnlocked,
    resetProgress,
    refreshRemoteProgress,
  };
}
