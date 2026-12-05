"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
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

interface ProgressStoreState {
  readonly data: ProgressData;
  readonly syncedUserId: string | null;
}

const SERVER_STORE_SNAPSHOT: ProgressStoreState = {
  data: DEFAULT_PROGRESS,
  syncedUserId: null,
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
    if (getClientSnapshot().syncedUserId !== null) return;
    if (event.key === null || event.key === PROGRESS_STORAGE_KEY) {
      setProgressStore({
        data: readProgressFromStorage(),
        syncedUserId: null,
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
    const supabase = createClient();

    void syncProgressOnLogin(supabase, userId, guestProgress)
      .then((merged) => {
        if (inFlightSyncUserId !== userId) return;
        inFlightSyncUserId = null;
        setProgressStore({ data: merged, syncedUserId: userId });
        if (hasProgressData(guestProgress)) {
          clearProgressFromStorage();
        }
      })
      .catch(() => {
        if (inFlightSyncUserId === userId) {
          inFlightSyncUserId = null;
          setProgressStore({
            data: getClientSnapshot().data,
            syncedUserId: userId,
          });
        }
      });
  }, [user, authLoading]);

  const refreshRemoteProgress = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      const remote = await fetchRemoteProgress(createClient(), user.id);
      setProgressStore({ data: remote, syncedUserId: user.id });
    } catch {
      // Keep current cached snapshot if network fails.
    }
  }, [user]);

  const completeLesson = useCallback(
    (slug: string, xpReward: number = DEFAULT_LESSON_XP): CompleteLessonResult => {
      const current = getClientSnapshot().data;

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
        setProgressStore({ data: alignedNext, syncedUserId: user.id });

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
      setProgressStore({ data: result.next, syncedUserId: null });
      writeProgressToStorage(result.next);
      return result;
    },
    [user, refreshRemoteProgress]
  );

  const progress = store.data;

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
    setProgressStore({
      data: DEFAULT_PROGRESS,
      syncedUserId: user ? user.id : null,
    });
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
  const isHydrated =
    clientMounted &&
    !authLoading &&
    authVerified &&
    (!user || (profileLoaded && store.syncedUserId === user.id));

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
