"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Info, Trophy } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { LeaderboardPodium } from "@/components/leaderboard/leaderboard-podium";
import { LeaderboardRow } from "@/components/leaderboard/leaderboard-row";
import { LeaderboardSpotlight } from "@/components/leaderboard/leaderboard-spotlight";
import {
  LeaderboardMobileTabs,
  LeaderboardSidebarTabs,
} from "@/components/leaderboard/leaderboard-tabs";
import { Button } from "@/components/ui/button";
import { LeaderboardPageSkeleton } from "@/components/ui/page-skeletons";
import { LEADERBOARD_COPY, LEADERBOARD_TABS } from "@/data/leaderboard";
import { useProgress } from "@/engine/use-progress";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type {
  LeaderboardCategory,
  LeaderboardCategoryEntryRow,
} from "@/lib/supabase/types";

const TOP_LIMIT = 50;

interface LeaderboardCacheData {
  readonly entries: readonly LeaderboardCategoryEntryRow[];
  readonly myRank: LeaderboardCategoryEntryRow | null;
}

function getScoreForCategory(
  entry: LeaderboardCategoryEntryRow,
  category: LeaderboardCategory
): number {
  if (category === "streak") return entry.streak;
  if (category === "community") {
    return entry.reputation + entry.answers_count + entry.posts_count;
  }
  return entry.xp;
}

export function LeaderboardView() {
  const {
    user,
    displayName,
    avatarUrl,
    reputation,
    loading: authLoading,
  } = useAuth();
  const { progress, effectiveStreak } = useProgress();
  const isConfigured = getSupabaseEnv() !== null;
  const [category, setCategory] = useState<LeaderboardCategory>("xp");
  const cacheKey = `leaderboard:${category}:${user?.id ?? "guest"}`;
  const cached = !authLoading
    ? getAppCache<LeaderboardCacheData>(cacheKey)
    : null;

  const [entries, setEntries] = useState<readonly LeaderboardCategoryEntryRow[]>(
    () => cached?.entries ?? []
  );
  const [myRank, setMyRank] = useState<LeaderboardCategoryEntryRow | null>(
    () => cached?.myRank ?? null
  );
  const [loadedKey, setLoadedKey] = useState<string | null>(() =>
    cached ? cacheKey : null
  );
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const hasData = loadedKey === cacheKey || cached !== null;
  const loading = isConfigured && (authLoading || (!hasData && !error));

  function handleSelectCategory(next: LeaderboardCategory): void {
    if (next === category) return;
    setCategory(next);
    setError(false);
    const nextKey = `leaderboard:${next}:${user?.id ?? "guest"}`;
    const nextCached = !authLoading
      ? getAppCache<LeaderboardCacheData>(nextKey)
      : null;
    if (nextCached) {
      setEntries(nextCached.entries);
      setMyRank(nextCached.myRank);
      setLoadedKey(nextKey);
    }
  }

  useEffect(() => {
    if (!isConfigured || authLoading) return;

    let active = true;

    async function fetchRows(): Promise<void> {
      try {
        const res = await fetch(
          `/api/leaderboard?category=${encodeURIComponent(category)}&limit=${TOP_LIMIT}`,
          { cache: "no-store" }
        );

        if (!active) return;
        if (!res.ok) {
          if (!getAppCache<LeaderboardCacheData>(cacheKey)) {
            setError(true);
          }
          return;
        }

        const payload = (await res.json()) as {
          entries?: LeaderboardCategoryEntryRow[];
          myRank?: LeaderboardCategoryEntryRow | null;
        };
        if (!active) return;

        const normalized: LeaderboardCategoryEntryRow[] = (
          payload.entries ?? []
        ).map((row) => ({
          ...row,
          rank: Number(row.rank),
        }));
        const nextRank = payload.myRank
          ? { ...payload.myRank, rank: Number(payload.myRank.rank) }
          : null;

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
  }, [isConfigured, authLoading, user, category, cacheKey, reloadTick]);

  const effectiveEntries =
    loadedKey === cacheKey ? entries : (cached?.entries ?? []);
  const effectiveMyRank =
    loadedKey === cacheKey ? myRank : (cached?.myRank ?? null);
  const activeTab =
    LEADERBOARD_TABS.find((item) => item.id === category) ?? LEADERBOARD_TABS[0];
  const hasAnyScore = effectiveEntries.some(
    (item) => getScoreForCategory(item, category) > 0
  );
  const showPodium =
    effectiveEntries.length >= 3 &&
    getScoreForCategory(effectiveEntries[0], category) > 0;
  const listEntries = showPodium ? effectiveEntries.slice(3) : effectiveEntries;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <h1 className="text-xl font-bold text-foreground sm:text-2xl">
        {LEADERBOARD_COPY.pageTitle}
      </h1>

      <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-[316px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[84px]">
          <LeaderboardSpotlight
            isAuthenticated={Boolean(user)}
            entry={effectiveMyRank}
            fallbackName={displayName}
            fallbackAvatar={avatarUrl}
            fallbackXp={progress.xp}
            fallbackStreak={effectiveStreak}
            fallbackReputation={reputation}
          />

          <LeaderboardSidebarTabs
            value={category}
            onChange={handleSelectCategory}
          />

          <section className="hidden rounded-2xl border border-border border-s-[3px] border-s-hint bg-card p-4 lg:block">
            <div className="mb-2.5 flex items-center gap-2">
              <Info
                aria-hidden="true"
                strokeWidth={2}
                className="size-4 shrink-0 text-hint"
              />
              <h2 className="text-xs font-bold text-foreground">
                {activeTab.tipTitle}
              </h2>
            </div>
            <ul className="flex flex-col gap-1.5 text-xs leading-[1.85] text-muted-foreground">
              {activeTab.tipItems.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-hint/70"
                  />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          <LeaderboardMobileTabs
            value={category}
            onChange={handleSelectCategory}
          />

          {loading ? (
            <LeaderboardPageSkeleton listOnly />
          ) : error ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">
                {LEADERBOARD_COPY.errorMessage}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setError(false);
                  setReloadTick((prev) => prev + 1);
                }}
              >
                {LEADERBOARD_COPY.retryLabel}
              </Button>
            </div>
          ) : effectiveEntries.length === 0 || !hasAnyScore ? (
            <div className="animate-tab-enter flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-primary">
                <Trophy aria-hidden="true" strokeWidth={1.75} className="size-6" />
              </span>
              <h2 className="text-base font-bold text-foreground">
                {activeTab.emptyTitle}
              </h2>
              <p className="max-w-[38ch] text-xs leading-[1.85] text-muted-foreground sm:text-sm">
                {activeTab.emptyDescription}
              </p>
              <Button
                render={<Link href={activeTab.emptyCtaHref} />}
                nativeButton={false}
                className="mt-1 px-6"
              >
                {activeTab.emptyCtaLabel}
              </Button>
            </div>
          ) : (
            <section
              key={category}
              aria-label={activeTab.heading}
              className="animate-tab-enter flex flex-col gap-4"
            >
              {showPodium ? (
                <LeaderboardPodium
                  entries={effectiveEntries}
                  category={category}
                  currentRank={
                    effectiveMyRank ? Number(effectiveMyRank.rank) : null
                  }
                />
              ) : null}

              {listEntries.length > 0 ? (
                <ol className="flex flex-col gap-2">
                  {listEntries.map((entry) => (
                    <LeaderboardRow
                      key={entry.rank}
                      entry={entry}
                      category={category}
                      isCurrentUser={Boolean(
                        effectiveMyRank &&
                          entry.rank === Number(effectiveMyRank.rank)
                      )}
                    />
                  ))}
                </ol>
              ) : null}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
