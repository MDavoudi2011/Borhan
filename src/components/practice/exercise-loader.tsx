"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CodeWorkspace } from "@/components/practice/code-workspace";
import { WorkspaceSkeleton } from "@/components/practice/workspace-skeleton";
import { Button } from "@/components/ui/button";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { PRACTICE_COPY } from "@/data/practice";
import {
  parsePracticeExerciseRow,
  type PracticeExerciseItem,
} from "@/engine/practice-schema";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

export interface ExerciseLoaderProps {
  slug: string;
}

export function ExerciseLoader({ slug }: ExerciseLoaderProps) {
  const isConfigured = getSupabaseEnv() !== null;
  const [exercise, setExercise] = useState<PracticeExerciseItem | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isConfigured) return;

    let active = true;
    const supabase = createClient();

    async function loadExercise(): Promise<void> {
      try {
        const { data, error: queryError } = await supabase
          .from("practice_exercises")
          .select("*")
          .eq("slug", slug)
          .eq("is_published", true)
          .maybeSingle();

        if (!active) return;
        if (queryError) {
          setError(true);
          setLoading(false);
          return;
        }

        setExercise(data ? parsePracticeExerciseRow(data) : null);
        setLoading(false);
      } catch {
        if (!active) return;
        setError(true);
        setLoading(false);
      }
    }

    void loadExercise();
    return () => {
      active = false;
    };
  }, [isConfigured, slug, reloadTick]);

  if (loading) {
    return <WorkspaceSkeleton />;
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center px-4">
        <RetryErrorCard
          title="بارگذاری تمرین ناموفق بود"
          description={PRACTICE_COPY.workspace.errorLoad}
          backHref="/practice"
          backLabel={PRACTICE_COPY.workspace.backToPractice}
          onRetry={() => {
            setError(false);
            setLoading(true);
            setReloadTick((prev) => prev + 1);
          }}
        />
      </main>
    );
  }

  if (!exercise) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-lg font-bold text-foreground">
          {PRACTICE_COPY.workspace.notFoundTitle}
        </h1>
        <p className="text-sm text-muted-foreground">
          {PRACTICE_COPY.workspace.notFoundDescription}
        </p>
        <Button render={<Link href="/practice" />} nativeButton={false}>
          {PRACTICE_COPY.workspace.backToPractice}
        </Button>
      </main>
    );
  }

  return (
    <CodeWorkspace
      key={exercise.id}
      mode="exercise"
      entityId={exercise.id}
      exerciseSlug={exercise.slug}
      title={exercise.title}
      statement={exercise.statement}
      difficulty={exercise.difficulty}
      xpReward={exercise.xpReward}
      starterCode={exercise.starterCode}
    />
  );
}
