"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ORDERED_PLAYABLE_SLUGS } from "@/content";
import {
  applyLessonCompletion,
  clearProgressFromStorage,
  DEFAULT_LESSON_XP,
  DEFAULT_PROGRESS,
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
  persistLessonCompletionToSupabase,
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

export function useProgress() {
  const { user, loading: authLoading } = useAuth();
  const progress = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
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
        setProgressSnapshot(merged);
        if (hasProgressData(guestProgress)) {
          clearProgressFromStorage();
        }
      })
      .catch(() => {
        if (inFlightSyncUserId === userId) {
          inFlightSyncUserId = null;
        }
      });
  }, [user, authLoading]);

  const completeLesson = useCallback(
    (slug: string, xpReward: number = DEFAULT_LESSON_XP): CompleteLessonResult => {
      const current = getClientSnapshot();
      const result = applyLessonCompletion(current, slug, xpReward);
      setProgressSnapshot(result.next);

      if (user) {
        void persistLessonCompletionToSupabase(
          createClient(),
          user.id,
          slug,
          result.next
        );
      } else {
        writeProgressToStorage(result.next);
      }

      return result;
    },
    [user]
  );

  const isLessonCompleted = useCallback(
    (slug: string): boolean => isLessonCompletedInProgress(progress, slug),
    [progress]
  );

  const isLessonUnlocked = useCallback(
    (slug: string): boolean =>
      isLessonUnlockedInProgress(progress, slug, ORDERED_PLAYABLE_SLUGS),
    [progress]
  );

  const resetProgress = useCallback((): void => {
    setProgressSnapshot(DEFAULT_PROGRESS);
    if (!user) {
      writeProgressToStorage(DEFAULT_PROGRESS);
    }
  }, [user]);

  const refreshRemoteProgress = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      const remote = await syncProgressOnLogin(
        createClient(),
        user.id,
        DEFAULT_PROGRESS
      );
      syncedUserId = user.id;
      setProgressSnapshot(remote);
    } catch {
      // Keep current cached snapshot if network fails.
    }
  }, [user]);

  const effectiveStreak = getEffectiveStreak(progress);
  const completedCount = ORDERED_PLAYABLE_SLUGS.filter((slug) =>
    isLessonCompletedInProgress(progress, slug)
  ).length;

  return {
    progress,
    effectiveStreak,
    completedCount,
    completeLesson,
    isLessonCompleted,
    isLessonUnlocked,
    resetProgress,
    refreshRemoteProgress,
  };
}
