"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { LeaderboardRow } from "@/components/leaderboard/leaderboard-row";
import { LeaderboardSpotlight } from "@/components/leaderboard/leaderboard-spotlight";
import { Button } from "@/components/ui/button";
import { LEADERBOARD_COPY } from "@/data/leaderboard";
import { useProgress } from "@/engine/use-progress";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { LeaderboardEntryRow } from "@/lib/supabase/types";

const TOP_LIMIT = 50;
const SKELETON_ROWS = [1, 2, 3, 4, 5] as const;

export function LeaderboardView() {
  const { user, displayName, avatarUrl, loading: authLoading } = useAuth();
  const { progress, effectiveStreak } = useProgress();
  const isConfigured = getSupabaseEnv() !== null;
  const [entries, setEntries] = useState<LeaderboardEntryRow[]>([]);
  const [myRank, setMyRank] = useState<LeaderboardEntryRow | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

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
          setError(true);
          setLoading(false);
          return;
        }

        const normalized = (topRows ?? []).map((row) => ({
          ...row,
          rank: Number(row.rank),
        }));
        setEntries(normalized);

        if (user) {
          const inTop = normalized.find((item) => item.user_id === user.id);
          if (inTop) {
            setMyRank(inTop);
          } else {
            const { data: rankRows } = await supabase.rpc("get_my_rank");
            if (!active) return;
            const selfRow = rankRows?.[0];
            setMyRank(
              selfRow ? { ...selfRow, rank: Number(selfRow.rank) } : null
            );
          }
        } else {
          setMyRank(null);
        }

        setError(false);
        setLoading(false);
      } catch {
        if (!active) return;
        setError(true);
        setLoading(false);
      }
    }

    void fetchRows();
    return () => {
      active = false;
    };
  }, [isConfigured, authLoading, user, reloadTick]);

  function handleRetry(): void {
    setLoading(true);
    setError(false);
    setReloadTick((prev) => prev + 1);
  }

  const hasAnyXp = entries.some((item) => item.xp > 0);

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-2xl items-center px-4 py-2 sm:px-6">
          <h1 className="inline-flex min-h-[44px] items-center text-base font-bold text-foreground sm:text-lg">
            {LEADERBOARD_COPY.pageTitle}
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-5 pb-8 sm:px-6">
        {!authLoading ? (
          <LeaderboardSpotlight
            isAuthenticated={Boolean(user)}
            entry={myRank}
            fallbackName={displayName}
            fallbackAvatar={avatarUrl}
            fallbackXp={progress.xp}
            fallbackStreak={effectiveStreak}
          />
        ) : (
          <div className="h-[126px] animate-pulse rounded-2xl border border-border bg-card/70" />
        )}

        {loading ? (
          <div aria-busy="true" className="flex flex-col gap-2">
            {SKELETON_ROWS.map((item) => (
              <div
                key={item}
                className="h-[62px] animate-pulse rounded-xl border border-border bg-card/70"
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {LEADERBOARD_COPY.errorMessage}
            </p>
            <Button variant="outline" onClick={handleRetry}>
              {LEADERBOARD_COPY.retryLabel}
            </Button>
          </div>
        ) : entries.length === 0 || !hasAnyXp ? (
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
          <section aria-label={LEADERBOARD_COPY.listHeading} className="flex flex-col gap-2.5">
            <h2 className="px-1 text-xs font-semibold text-muted-foreground">
              {LEADERBOARD_COPY.listHeading}
            </h2>
            <ol className="flex flex-col gap-2">
              {entries.map((entry) => (
                <LeaderboardRow
                  key={entry.user_id}
                  entry={entry}
                  isCurrentUser={Boolean(user && entry.user_id === user.id)}
                />
              ))}
            </ol>
          </section>
        )}
      </main>
    </div>
  );
}
