"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { DailyChallengeCard } from "@/components/practice/daily-challenge-card";
import { ExerciseBank } from "@/components/practice/exercise-bank";
import { PracticePageSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { PRACTICE_COPY } from "@/data/practice";
import { resolveCompletionIds } from "@/engine/practice-completions";
import {
  parseDailyChallengeRow,
  parsePracticeExerciseRow,
  type DailyChallengeItem,
  type PracticeExerciseItem,
} from "@/engine/practice-schema";
import { readGuestPractice } from "@/engine/practice-storage";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { getTehranDateString } from "@/lib/date";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

interface PracticeHubCacheData {
  readonly dailyChallenge: DailyChallengeItem | null;
  readonly exercises: readonly PracticeExerciseItem[];
  readonly completedDailyIds: readonly string[];
  readonly completedExerciseIds: readonly string[];
}

export function PracticeHub() {
  const { user, loading: authLoading } = useAuth();
  const isConfigured = getSupabaseEnv() !== null;
  const cacheKey = `practice:${user?.id ?? "guest"}`;
  const cached = !authLoading
    ? getAppCache<PracticeHubCacheData>(cacheKey)
    : null;

  const [dailyChallenge, setDailyChallenge] =
    useState<DailyChallengeItem | null>(() => cached?.dailyChallenge ?? null);
  const [exercises, setExercises] = useState<readonly PracticeExerciseItem[]>(
    () => cached?.exercises ?? []
  );
  const [completedDailyIds, setCompletedDailyIds] = useState<Set<string>>(
    () => new Set(cached?.completedDailyIds ?? [])
  );
  const [completedExerciseIds, setCompletedExerciseIds] = useState<Set<string>>(
    () => new Set(cached?.completedExerciseIds ?? [])
  );
  const [loadedKey, setLoadedKey] = useState<string | null>(() =>
    cached ? cacheKey : null
  );
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const hasData = loadedKey === cacheKey || cached !== null;
  const loading = isConfigured && !hasData && !error;

  useEffect(() => {
    if (!isConfigured || authLoading) return;

    let active = true;
    const supabase = createClient();

    async function loadPracticeData(): Promise<void> {
      try {
        const todayTehran = getTehranDateString();
        const [dailyRes, exercisesRes] = await Promise.all([
          supabase
            .from("daily_challenges")
            .select("*")
            .lte("challenge_date", todayTehran)
            .order("challenge_date", { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from("practice_exercises")
            .select("*")
            .eq("is_published", true)
            .order("created_at", { ascending: false }),
        ]);

        if (!active) return;

        if (exercisesRes.error) {
          console.error("[practice-hub] Failed to fetch exercises:", exercisesRes.error);
          if (!getAppCache<PracticeHubCacheData>(cacheKey)) {
            setError(true);
          }
          return;
        }

        if (dailyRes.error) {
          console.error("[practice-hub] Failed to fetch daily challenge:", dailyRes.error);
        }

        const parsedDaily =
          !dailyRes.error && dailyRes.data
            ? parseDailyChallengeRow(dailyRes.data)
            : null;
        const parsedExercises = (exercisesRes.data ?? []).flatMap((row) => {
          const item = parsePracticeExerciseRow(row);
          return item ? [item] : [];
        });

        let dailyIds: string[] = [];
        let exerciseIds: string[] = [];

        if (user) {
          const [dailyCompRes, exCompRes] = await Promise.all([
            supabase
              .from("daily_challenge_completions")
              .select("challenge_id")
              .eq("user_id", user.id),
            supabase
              .from("practice_completions")
              .select("exercise_id")
              .eq("user_id", user.id),
          ]);

          if (!active) return;

          if (dailyCompRes.error) {
            console.error(
              "[practice-hub] Failed to fetch daily completions:",
              dailyCompRes.error
            );
          }
          if (exCompRes.error) {
            console.error(
              "[practice-hub] Failed to fetch exercise completions:",
              exCompRes.error
            );
          }

          const previousCache = getAppCache<PracticeHubCacheData>(cacheKey);
          const dailyCompletion = resolveCompletionIds({
            succeeded: !dailyCompRes.error,
            queriedIds: (dailyCompRes.data ?? []).map((r) => r.challenge_id),
            hasCachedValue: previousCache !== null,
            cachedIds: previousCache?.completedDailyIds ?? [],
          });
          const exerciseCompletion = resolveCompletionIds({
            succeeded: !exCompRes.error,
            queriedIds: (exCompRes.data ?? []).map((r) => r.exercise_id),
            hasCachedValue: previousCache !== null,
            cachedIds: previousCache?.completedExerciseIds ?? [],
          });

          if (!dailyCompletion.ok || !exerciseCompletion.ok) {
            setError(true);
            return;
          }

          dailyIds = dailyCompletion.ids;
          exerciseIds = exerciseCompletion.ids;
        } else {
          const guest = readGuestPractice();
          dailyIds = [...guest.dailyIds];
          exerciseIds = [...guest.exerciseIds];
        }

        const payload: PracticeHubCacheData = {
          dailyChallenge: parsedDaily,
          exercises: parsedExercises,
          completedDailyIds: dailyIds,
          completedExerciseIds: exerciseIds,
        };

        setAppCache(cacheKey, payload);
        setDailyChallenge(parsedDaily);
        setExercises(parsedExercises);
        setCompletedDailyIds(new Set(dailyIds));
        setCompletedExerciseIds(new Set(exerciseIds));
        setError(false);
        setLoadedKey(cacheKey);
      } catch {
        if (!active) return;
        if (!getAppCache<PracticeHubCacheData>(cacheKey)) {
          setError(true);
        }
      }
    }

    void loadPracticeData();
    return () => {
      active = false;
    };
  }, [isConfigured, authLoading, user, cacheKey, reloadTick]);

  const effectiveDaily =
    loadedKey === cacheKey ? dailyChallenge : (cached?.dailyChallenge ?? dailyChallenge);
  const effectiveExercises =
    loadedKey === cacheKey ? exercises : (cached?.exercises ?? exercises);
  const effectiveDailySet =
    loadedKey === cacheKey
      ? completedDailyIds
      : new Set(cached?.completedDailyIds ?? []);
  const effectiveExerciseSet =
    loadedKey === cacheKey
      ? completedExerciseIds
      : new Set(cached?.completedExerciseIds ?? []);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <h1 className="sr-only">تمرین</h1>
      {loading ? (
        <PracticePageSkeleton />
      ) : error ? (
        <div className="my-auto py-8">
          <RetryErrorCard
            title="بارگذاری تمرین‌ها ناموفق بود"
            description={PRACTICE_COPY.workspace.errorLoad}
            onRetry={() => {
              setError(false);
              setReloadTick((prev) => prev + 1);
            }}
          />
        </div>
      ) : (
        <div className="animate-page-enter">
          <ExerciseBank
            exercises={effectiveExercises}
            completedIds={effectiveExerciseSet}
            dailyCard={
              <DailyChallengeCard
                challenge={effectiveDaily}
                completed={Boolean(
                  effectiveDaily && effectiveDailySet.has(effectiveDaily.id)
                )}
              />
            }
          />
        </div>
      )}
    </main>
  );
}
