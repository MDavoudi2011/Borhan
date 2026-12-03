"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CodeWorkspace } from "@/components/practice/code-workspace";
import { Button } from "@/components/ui/button";
import { PRACTICE_COPY } from "@/data/practice";
import {
  parseDailyChallengeRow,
  type DailyChallengeItem,
} from "@/engine/practice-schema";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

export function DailyChallengeLoader() {
  const isConfigured = getSupabaseEnv() !== null;
  const [challenge, setChallenge] = useState<DailyChallengeItem | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isConfigured) return;

    let active = true;
    const supabase = createClient();

    async function loadDaily(): Promise<void> {
      try {
        const { data, error: queryError } = await supabase
          .from("daily_challenges")
          .select("*")
          .order("challenge_date", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!active) return;
        if (queryError) {
          setError(true);
          setLoading(false);
          return;
        }

        setChallenge(data ? parseDailyChallengeRow(data) : null);
        setLoading(false);
      } catch {
        if (!active) return;
        setError(true);
        setLoading(false);
      }
    }

    void loadDaily();
    return () => {
      active = false;
    };
  }, [isConfigured]);

  if (loading) {
    return (
      <div className="flex h-dvh flex-col gap-4 bg-background p-4">
        <div className="h-12 animate-pulse rounded-xl bg-card" />
        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="animate-pulse rounded-2xl bg-card lg:col-span-5" />
          <div className="animate-pulse rounded-2xl bg-card lg:col-span-7" />
        </div>
      </div>
    );
  }

  if (error || !challenge) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-lg font-bold text-foreground">
          {error
            ? PRACTICE_COPY.workspace.errorLoad
            : PRACTICE_COPY.workspace.dailyNotFoundTitle}
        </h1>
        {!error ? (
          <p className="text-sm text-muted-foreground">
            {PRACTICE_COPY.workspace.dailyNotFoundDescription}
          </p>
        ) : null}
        <Button render={<Link href="/practice" />} nativeButton={false}>
          {PRACTICE_COPY.workspace.backToPractice}
        </Button>
      </main>
    );
  }

  return (
    <CodeWorkspace
      mode="daily"
      entityId={challenge.id}
      title={challenge.title}
      statement={challenge.statement}
      difficulty={challenge.difficulty}
      xpReward={challenge.xpReward}
      starterCode={challenge.starterCode}
    />
  );
}
