"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MessagesSquare, Plus } from "lucide-react";
import { CommunityFilters } from "@/components/community/community-filters";
import { CommunitySidebar } from "@/components/community/community-sidebar";
import { ForumPostCard } from "@/components/community/forum-post-card";
import { Button } from "@/components/ui/button";
import { CommunityFeedCardsSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { COMMUNITY_COPY, FORUM_TAG_SLUGS } from "@/data/community";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { fetchForumFeed, fetchForumTopContributors } from "@/lib/community";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type {
  ForumContributorRow,
  ForumFeedFilter,
  ForumFeedItemRow,
  ForumPostType,
  ForumTagSlug,
} from "@/lib/supabase/types";

const CONTRIBUTORS_CACHE_KEY = "community:contributors";

function getFeedCacheKey(
  tag: ForumTagSlug | null,
  filter: ForumFeedFilter
): string {
  return `community:feed:${tag ?? "all"}:${filter}`;
}

function parseInitialTag(raw: string | null): ForumTagSlug | null {
  if (!raw) return null;
  return FORUM_TAG_SLUGS.includes(raw as ForumTagSlug)
    ? (raw as ForumTagSlug)
    : null;
}

export function CommunityFeed() {
  const isConfigured = getSupabaseEnv() !== null;
  const searchParams = useSearchParams();
  const [selectedTag, setSelectedTag] = useState<ForumTagSlug | null>(() =>
    parseInitialTag(searchParams.get("tag"))
  );
  const [selectedPostType, setSelectedPostType] =
    useState<ForumPostType | null>(null);
  const [filter, setFilter] = useState<ForumFeedFilter>("latest");
  const [search, setSearch] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const cacheKey = getFeedCacheKey(selectedTag, filter);
  const initialCached = getAppCache<ForumFeedItemRow[]>(cacheKey);
  const initialContributors = getAppCache<ForumContributorRow[]>(
    CONTRIBUTORS_CACHE_KEY
  );

  const [posts, setPosts] = useState<ForumFeedItemRow[]>(initialCached ?? []);
  const [loading, setLoading] = useState<boolean>(
    isConfigured && !initialCached
  );
  const [error, setError] = useState(false);

  const [contributors, setContributors] = useState<ForumContributorRow[]>(
    initialContributors ?? []
  );
  const [loadingContributors, setLoadingContributors] = useState<boolean>(
    isConfigured && !initialContributors
  );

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

  useEffect(() => {
    if (!isConfigured) return;
    let active = true;

    async function loadContributors(): Promise<void> {
      try {
        const rows = await fetchForumTopContributors(5);
        if (!active) return;
        setContributors(rows);
        setAppCache(CONTRIBUTORS_CACHE_KEY, rows);
      } catch {
        // Non-critical sidebar data
      } finally {
        if (active) setLoadingContributors(false);
      }
    }

    void loadContributors();
    return () => {
      active = false;
    };
  }, [isConfigured]);

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (selectedPostType && p.post_type !== selectedPostType) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        (p.author_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [posts, selectedPostType, search]);

  const hasActiveFilters = Boolean(
    selectedTag || selectedPostType || filter !== "latest" || search.trim()
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-5 pb-12 sm:px-6 sm:pt-7">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          {COMMUNITY_COPY.feed.title}
        </h1>

        <Button
          render={<Link href="/community/new" />}
          nativeButton={false}
          className="shrink-0 px-3.5 sm:px-4"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{COMMUNITY_COPY.feed.newPostCta}</span>
        </Button>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_272px]">
        <div className="flex min-w-0 flex-col gap-4">
          <CommunityFilters
            search={search}
            onSearchChange={setSearch}
            filter={filter}
            onSelectFilter={(nextFilter) =>
              applyQuerySelection(selectedTag, nextFilter)
            }
            selectedPostType={selectedPostType}
            onSelectPostType={setSelectedPostType}
            selectedTag={selectedTag}
            onSelectTag={(nextTag) => applyQuerySelection(nextTag, filter)}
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
                      setSelectedPostType(null);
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
                  <Plus
                    aria-hidden="true"
                    strokeWidth={2.2}
                    data-icon="inline-start"
                  />
                  <span>{COMMUNITY_COPY.feed.newPostCta}</span>
                </Button>
              </div>
            </div>
          ) : (
            <section
              aria-label="فهرست گفتگوها"
              className="flex flex-col gap-3"
            >
              {visiblePosts.map((post) => (
                <ForumPostCard
                  key={post.id}
                  post={post}
                  onSelectTag={(slug) =>
                    applyQuerySelection(
                      selectedTag === slug ? null : slug,
                      filter
                    )
                  }
                />
              ))}
            </section>
          )}
        </div>

        <CommunitySidebar
          selectedPostType={selectedPostType}
          onSelectPostType={setSelectedPostType}
          selectedTag={selectedTag}
          onSelectTag={(nextTag) => applyQuerySelection(nextTag, filter)}
          contributors={contributors}
          loadingContributors={loadingContributors}
        />
      </div>
    </main>
  );
}
