"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { LeaderboardRow } from "@/components/leaderboard/leaderboard-row";
import { LeaderboardSpotlight } from "@/components/leaderboard/leaderboard-spotlight";
import { Button } from "@/components/ui/button";
import { LeaderboardPageSkeleton } from "@/components/ui/page-skeletons";
import { LEADERBOARD_COPY } from "@/data/leaderboard";
import { useProgress } from "@/engine/use-progress";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { LeaderboardEntryRow } from "@/lib/supabase/types";

const TOP_LIMIT = 50;

interface LeaderboardCacheData {
  readonly entries: readonly LeaderboardEntryRow[];
  readonly myRank: LeaderboardEntryRow | null;
}

export function LeaderboardView() {
  const { user, displayName, avatarUrl, loading: authLoading } = useAuth();
  const { progress, effectiveStreak } = useProgress();
  const isConfigured = getSupabaseEnv() !== null;
  const cacheKey = `leaderboard:${user?.id ?? "guest"}`;
  const cached = !authLoading
    ? getAppCache<LeaderboardCacheData>(cacheKey)
    : null;

  const [entries, setEntries] = useState<readonly LeaderboardEntryRow[]>(
    () => cached?.entries ?? []
  );
  const [myRank, setMyRank] = useState<LeaderboardEntryRow | null>(
    () => cached?.myRank ?? null
  );
  const [loadedKey, setLoadedKey] = useState<string | null>(() =>
    cached ? cacheKey : null
  );
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const hasData = loadedKey === cacheKey || cached !== null;
  const loading = isConfigured && (authLoading || (!hasData && !error));

  useEffect(() => {
    if (!isConfigured || authLoading) return;

    let active = true;
    const supabase = createClient();

    async function fetchRows(): Promise<void> {
      try {
        const { data: topRows, error: topError } = await supabase.rpc(
          "get_leaderboard",
          { limit_count: TOP_LIMIT }
        );

        if (!active) return;
        if (topError) {
          if (!getAppCache<LeaderboardCacheData>(cacheKey)) {
            setError(true);
          }
          return;
        }

        const normalized: LeaderboardEntryRow[] = (topRows ?? []).map((row) => ({
          ...row,
          rank: Number(row.rank),
        }));

        let nextRank: LeaderboardEntryRow | null = null;
        if (user) {
          const inTop = normalized.find((item) => item.user_id === user.id);
          if (inTop) {
            nextRank = inTop;
          } else {
            const { data: rankRows } = await supabase.rpc("get_my_rank");
            if (!active) return;
            const selfRow = rankRows?.[0];
            nextRank = selfRow
              ? { ...selfRow, rank: Number(selfRow.rank) }
              : null;
          }
        }

        setAppCache<LeaderboardCacheData>(cacheKey, {
          entries: normalized,
          myRank: nextRank,
        });
        setEntries(normalized);
        setMyRank(nextRank);
        setError(false);
        setLoadedKey(cacheKey);
      } catch {
        if (!active) return;
        if (!getAppCache<LeaderboardCacheData>(cacheKey)) {
          setError(true);
        }
      }
    }

    void fetchRows();
    return () => {
      active = false;
    };
  }, [isConfigured, authLoading, user, cacheKey, reloadTick]);

  function handleRetry(): void {
    setError(false);
    setReloadTick((prev) => prev + 1);
  }

  const effectiveEntries =
    loadedKey === cacheKey ? entries : (cached?.entries ?? entries);
  const effectiveMyRank =
    loadedKey === cacheKey ? myRank : (cached?.myRank ?? myRank);
  const hasAnyXp = effectiveEntries.some((item) => item.xp > 0);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-6 pb-8 sm:px-6">
      {loading ? (
        <LeaderboardPageSkeleton />
      ) : (
        <div className="animate-step-enter flex flex-col gap-5">
          <LeaderboardSpotlight
            isAuthenticated={Boolean(user)}
            entry={effectiveMyRank}
            fallbackName={displayName}
            fallbackAvatar={avatarUrl}
            fallbackXp={progress.xp}
            fallbackStreak={effectiveStreak}
          />

          {error ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">
                {LEADERBOARD_COPY.errorMessage}
              </p>
              <Button variant="outline" onClick={handleRetry}>
                {LEADERBOARD_COPY.retryLabel}
              </Button>
            </div>
          ) : effectiveEntries.length === 0 || !hasAnyXp ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                <Trophy aria-hidden="true" strokeWidth={1.75} className="size-6" />
              </span>
              <h2 className="text-base font-bold text-foreground">
                {LEADERBOARD_COPY.emptyTitle}
              </h2>
              <p className="max-w-[38ch] text-xs leading-[1.85] text-muted-foreground sm:text-sm">
                {LEADERBOARD_COPY.emptyDescription}
              </p>
              <Button
                render={<Link href="/learn" />}
                nativeButton={false}
                className="mt-1 px-6"
              >
                {LEADERBOARD_COPY.emptyCta}
              </Button>
            </div>
          ) : (
            <section
              aria-label={LEADERBOARD_COPY.listHeading}
              className="flex flex-col gap-2.5"
            >
              <h2 className="px-1 text-xs font-semibold text-muted-foreground">
                {LEADERBOARD_COPY.listHeading}
              </h2>
              <ol className="flex flex-col gap-2">
                {effectiveEntries.map((entry) => (
                  <LeaderboardRow
                    key={entry.user_id}
                    entry={entry}
                    isCurrentUser={Boolean(user && entry.user_id === user.id)}
                  />
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
