"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MessagesSquare, Plus } from "lucide-react";
import { CommunityFilters } from "@/components/community/community-filters";
import { ForumPostCard } from "@/components/community/forum-post-card";
import { Button } from "@/components/ui/button";
import { CommunityFeedCardsSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { COMMUNITY_COPY } from "@/data/community";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { fetchForumFeed } from "@/lib/community";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type {
  ForumFeedFilter,
  ForumFeedItemRow,
  ForumTagSlug,
} from "@/lib/supabase/types";

function getFeedCacheKey(
  tag: ForumTagSlug | null,
  filter: ForumFeedFilter
): string {
  return `community:feed:${tag ?? "all"}:${filter}`;
}

export function CommunityFeed() {
  const isConfigured = getSupabaseEnv() !== null;
  const [selectedTag, setSelectedTag] = useState<ForumTagSlug | null>(null);
  const [filter, setFilter] = useState<ForumFeedFilter>("latest");
  const [search, setSearch] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const cacheKey = getFeedCacheKey(selectedTag, filter);
  const initialCached = getAppCache<ForumFeedItemRow[]>(cacheKey);

  const [posts, setPosts] = useState<ForumFeedItemRow[]>(initialCached ?? []);
  const [loading, setLoading] = useState<boolean>(
    isConfigured && !initialCached
  );
  const [error, setError] = useState(false);

  function applyQuerySelection(
    nextTag: ForumTagSlug | null,
    nextFilter: ForumFeedFilter
  ): void {
    const nextKey = getFeedCacheKey(nextTag, nextFilter);
    const cached = getAppCache<ForumFeedItemRow[]>(nextKey);
    setSelectedTag(nextTag);
    setFilter(nextFilter);
    setError(false);
    if (cached) {
      setPosts(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
  }

  useEffect(() => {
    if (!isConfigured) return;

    let active = true;
    const hasCached = Boolean(getAppCache<ForumFeedItemRow[]>(cacheKey));

    async function load(): Promise<void> {
      try {
        const rows = await fetchForumFeed({
          tag: selectedTag,
          filter,
          limit: 60,
        });
        if (!active) return;
        setPosts(rows);
        setAppCache(cacheKey, rows);
        setError(false);
        setLoading(false);
      } catch {
        if (!active) return;
        if (!hasCached) setError(true);
        setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [isConfigured, cacheKey, selectedTag, filter, reloadTick]);

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        (p.author_name ?? "").toLowerCase().includes(q)
    );
  }, [posts, search]);

  const hasActiveFilters = Boolean(
    selectedTag || filter !== "latest" || search.trim()
  );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 pt-5 pb-10 sm:px-6 sm:pt-7">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            {COMMUNITY_COPY.feed.title}
          </h1>
          <p className="text-xs leading-[1.75] text-muted-foreground sm:text-sm">
            {COMMUNITY_COPY.feed.subtitle}
          </p>
        </div>

        <Button
          render={<Link href="/community/new" />}
          nativeButton={false}
          className="shrink-0 px-3.5 sm:px-4"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{COMMUNITY_COPY.feed.newPostCta}</span>
        </Button>
      </header>

      <CommunityFilters
        search={search}
        onSearchChange={setSearch}
        selectedTag={selectedTag}
        onSelectTag={(nextTag) => applyQuerySelection(nextTag, filter)}
        filter={filter}
        onSelectFilter={(nextFilter) =>
          applyQuerySelection(selectedTag, nextFilter)
        }
      />

      {loading ? (
        <CommunityFeedCardsSkeleton />
      ) : error ? (
        <RetryErrorCard
          title={COMMUNITY_COPY.feed.loadErrorTitle}
          description={COMMUNITY_COPY.feed.loadErrorDescription}
          onRetry={() => {
            setError(false);
            setLoading(true);
            setReloadTick((prev) => prev + 1);
          }}
        />
      ) : visiblePosts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-5 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary text-muted-foreground">
            <MessagesSquare
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-6"
            />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-bold text-foreground">
              {COMMUNITY_COPY.feed.emptyTitle}
            </h2>
            <p className="max-w-sm text-xs leading-[1.8] text-muted-foreground sm:text-sm">
              {COMMUNITY_COPY.feed.emptyDescription}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  applyQuerySelection(null, "latest");
                }}
              >
                {COMMUNITY_COPY.feed.resetFilters}
              </Button>
            ) : null}
            <Button
              render={<Link href="/community/new" />}
              nativeButton={false}
            >
              <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
              <span>{COMMUNITY_COPY.feed.newPostCta}</span>
            </Button>
          </div>
        </div>
      ) : (
        <section aria-label="فهرست گفتگوها" className="flex flex-col gap-3">
          {visiblePosts.map((post) => (
            <ForumPostCard key={post.id} post={post} />
          ))}
        </section>
      )}
    </main>
  );
}
