"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CodeWorkspace } from "@/components/practice/code-workspace";
import { WorkspaceSkeleton } from "@/components/practice/workspace-skeleton";
import { Button } from "@/components/ui/button";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { PRACTICE_COPY } from "@/data/practice";
import {
  parseDailyChallengeRow,
  type DailyChallengeItem,
} from "@/engine/practice-schema";
import { getTehranDateString } from "@/lib/date";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

export function DailyChallengeLoader() {
  const isConfigured = getSupabaseEnv() !== null;
  const [challenge, setChallenge] = useState<DailyChallengeItem | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isConfigured) return;

    let active = true;
    const supabase = createClient();

    async function loadDaily(): Promise<void> {
      try {
        const todayTehran = getTehranDateString();
        const { data, error: queryError } = await supabase
          .from("daily_challenges")
          .select("*")
          .lte("challenge_date", todayTehran)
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
  }, [isConfigured, reloadTick]);

  if (loading) {
    return <WorkspaceSkeleton />;
  }

  if (error) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center px-4">
        <RetryErrorCard
          title="بارگذاری چالش روز ناموفق بود"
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

  if (!challenge) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-lg font-bold text-foreground">
          {PRACTICE_COPY.workspace.dailyNotFoundTitle}
        </h1>
        <p className="text-sm text-muted-foreground">
          {PRACTICE_COPY.workspace.dailyNotFoundDescription}
        </p>
        <Button render={<Link href="/practice" />} nativeButton={false}>
          {PRACTICE_COPY.workspace.backToPractice}
        </Button>
      </main>
    );
  }

  return (
    <CodeWorkspace
      key={challenge.id}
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
