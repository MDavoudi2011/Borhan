"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { DailyChallengeCard } from "@/components/practice/daily-challenge-card";
import { ExerciseBank } from "@/components/practice/exercise-bank";
import { Button } from "@/components/ui/button";
import { PRACTICE_COPY } from "@/data/practice";
import {
  parseDailyChallengeRow,
  parsePracticeExerciseRow,
  type DailyChallengeItem,
  type PracticeExerciseItem,
} from "@/engine/practice-schema";
import { readGuestPractice } from "@/engine/practice-storage";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

const SKELETON_CARDS = [1, 2, 3] as const;

export function PracticeHub() {
  const { user, loading: authLoading } = useAuth();
  const isConfigured = getSupabaseEnv() !== null;
  const [dailyChallenge, setDailyChallenge] =
    useState<DailyChallengeItem | null>(null);
  const [exercises, setExercises] = useState<PracticeExerciseItem[]>([]);
  const [completedDailyIds, setCompletedDailyIds] = useState<Set<string>>(
    () => new Set()
  );
  const [completedExerciseIds, setCompletedExerciseIds] = useState<Set<string>>(
    () => new Set()
  );
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isConfigured || authLoading) return;

    let active = true;
    const supabase = createClient();

    async function loadPracticeData(): Promise<void> {
      try {
        const [dailyRes, exercisesRes] = await Promise.all([
          supabase
            .from("daily_challenges")
            .select("*")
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

        if (dailyRes.error || exercisesRes.error) {
          setError(true);
          setLoading(false);
          return;
        }

        const parsedDaily = dailyRes.data
          ? parseDailyChallengeRow(dailyRes.data)
          : null;
        const parsedExercises = (exercisesRes.data ?? []).flatMap((row) => {
          const item = parsePracticeExerciseRow(row);
          return item ? [item] : [];
        });

        setDailyChallenge(parsedDaily);
        setExercises(parsedExercises);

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
          setCompletedDailyIds(
            new Set((dailyCompRes.data ?? []).map((r) => r.challenge_id))
          );
          setCompletedExerciseIds(
            new Set((exCompRes.data ?? []).map((r) => r.exercise_id))
          );
        } else {
          const guest = readGuestPractice();
          setCompletedDailyIds(new Set(guest.dailyIds));
          setCompletedExerciseIds(new Set(guest.exerciseIds));
        }

        setError(false);
        setLoading(false);
      } catch {
        if (!active) return;
        setError(true);
        setLoading(false);
      }
    }

    void loadPracticeData();
    return () => {
      active = false;
    };
  }, [isConfigured, authLoading, user, reloadTick]);

  function handleRetry(): void {
    setLoading(true);
    setError(false);
    setReloadTick((prev) => prev + 1);
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-2xl items-center px-4 py-2 sm:px-6">
          <h1 className="inline-flex min-h-[44px] items-center text-base font-bold text-foreground sm:text-lg">
            {PRACTICE_COPY.pageTitle}
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-5 pb-8 sm:px-6">
        {loading ? (
          <div aria-busy="true" className="flex flex-col gap-4">
            <div className="h-44 animate-pulse rounded-2xl border border-border bg-card/70" />
            <div className="h-11 animate-pulse rounded-xl border border-border bg-card/70" />
            {SKELETON_CARDS.map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-2xl border border-border bg-card/70"
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {PRACTICE_COPY.player.errorLoad}
            </p>
            <Button variant="outline" onClick={handleRetry}>
              تلاش مجدد
            </Button>
          </div>
        ) : (
          <>
            <DailyChallengeCard
              challenge={dailyChallenge}
              completed={Boolean(
                dailyChallenge && completedDailyIds.has(dailyChallenge.id)
              )}
            />

            <ExerciseBank
              exercises={exercises}
              completedIds={completedExerciseIds}
            />
          </>
        )}
      </main>
    </div>
  );
}
