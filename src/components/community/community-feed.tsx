"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MessagesSquare, Plus } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { CommunityFilters } from "@/components/community/community-filters";
import { CommunitySidebar } from "@/components/community/community-sidebar";
import { ForumPostCard } from "@/components/community/forum-post-card";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { CommunityFeedCardsSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { COMMUNITY_COPY, FORUM_TAG_SLUGS } from "@/data/community";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { fetchForumFeed, toggleForumVote } from "@/lib/community";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type {
  ForumFeedFilter,
  ForumFeedItemRow,
  ForumPostType,
  ForumTagSlug,
} from "@/lib/supabase/types";

const PAGE_SIZE = 40;

function getFeedCacheKey(
  tag: ForumTagSlug | null,
  filter: ForumFeedFilter,
  postType: ForumPostType | null,
  searchQuery = ""
): string {
  const normalizedSearch = searchQuery.trim().toLowerCase();
  return `community:feed:${tag ?? "all"}:${filter}:${postType ?? "all"}:${normalizedSearch}`;
}

function parseInitialTag(raw: string | null): ForumTagSlug | null {
  if (!raw) return null;
  return FORUM_TAG_SLUGS.includes(raw as ForumTagSlug)
    ? (raw as ForumTagSlug)
    : null;
}

function parseInitialPostType(raw: string | null): ForumPostType | null {
  if (raw === "question" || raw === "theorem" || raw === "discussion") {
    return raw;
  }
  return null;
}

export function CommunityFeed() {
  const isConfigured = getSupabaseEnv() !== null;
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [selectedTag, setSelectedTag] = useState<ForumTagSlug | null>(() =>
    parseInitialTag(searchParams.get("tag"))
  );
  const [selectedPostType, setSelectedPostType] =
    useState<ForumPostType | null>(() =>
      parseInitialPostType(searchParams.get("type"))
    );
  const [filter, setFilter] = useState<ForumFeedFilter>("latest");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [likingPostId, setLikingPostId] = useState<string | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const cacheKey = getFeedCacheKey(
    selectedTag,
    filter,
    selectedPostType,
    debouncedSearch
  );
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
    const nextKey = getFeedCacheKey(
      nextTag,
      nextFilter,
      selectedPostType,
      debouncedSearch
    );
    const cached = getAppCache<ForumFeedItemRow[]>(nextKey);
    setSelectedTag(nextTag);
    setFilter(nextFilter);
    setError(false);
    if (cached) {
      setPosts(cached);
      setHasMore(cached.length >= PAGE_SIZE);
      setLoading(false);
    } else {
      setHasMore(false);
      setLoading(true);
    }
  }

  function handleSelectPostType(nextPostType: ForumPostType | null): void {
    const nextKey = getFeedCacheKey(
      selectedTag,
      filter,
      nextPostType,
      debouncedSearch
    );
    const cached = getAppCache<ForumFeedItemRow[]>(nextKey);
    setSelectedPostType(nextPostType);
    setError(false);
    if (cached) {
      setPosts(cached);
      setHasMore(cached.length >= PAGE_SIZE);
      setLoading(false);
    } else {
      setHasMore(false);
      setLoading(true);
    }
  }

  function handleClearAllFilters(): void {
    setSearch("");
    setDebouncedSearch("");
    setSelectedPostType(null);
    const nextKey = getFeedCacheKey(null, "latest", null, "");
    const cached = getAppCache<ForumFeedItemRow[]>(nextKey);
    setSelectedTag(null);
    setFilter("latest");
    setError(false);
    if (cached) {
      setPosts(cached);
      setHasMore(cached.length >= PAGE_SIZE);
      setLoading(false);
    } else {
      setHasMore(false);
      setLoading(true);
    }
  }

  async function handleTogglePostLike(postId: string): Promise<void> {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setLikingPostId(postId);
    try {
      const res = await toggleForumVote("post", postId);
      setPosts((prev) => {
        const next = prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                viewer_voted: res.voted,
                upvotes_count: res.upvotes_count,
              }
            : p
        );
        setAppCache(cacheKey, next);
        return next;
      });
    } catch {
      // Self-vote or network failure ignored cleanly
    } finally {
      setLikingPostId(null);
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
          search: debouncedSearch || undefined,
          postType: selectedPostType,
          limit: PAGE_SIZE,
          offset: 0,
        });
        if (!active) return;
        setPosts(rows);
        setHasMore(rows.length >= PAGE_SIZE);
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
  }, [
    isConfigured,
    cacheKey,
    selectedTag,
    filter,
    selectedPostType,
    debouncedSearch,
    reloadTick,
    user?.id,
  ]);

  async function handleLoadMore(): Promise<void> {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const last = posts[posts.length - 1];
      const more = await fetchForumFeed({
        tag: selectedTag,
        filter,
        search: debouncedSearch || undefined,
        postType: selectedPostType,
        limit: PAGE_SIZE,
        cursor: last
          ? {
              pinned: last.is_pinned,
              score: filter === "popular" ? last.upvotes_count : 0,
              createdAt: last.created_at,
              id: last.id,
            }
          : null,
      });
      setPosts((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const merged = [...prev, ...more.filter((item) => !seen.has(item.id))];
        setAppCache(cacheKey, merged);
        return merged;
      });
      setHasMore(more.length >= PAGE_SIZE);
    } catch {
      // Keep already-loaded rows safely
    } finally {
      setLoadingMore(false);
    }
  }

  const hasActiveFilters = Boolean(
    selectedTag || selectedPostType || filter !== "latest" || search.trim()
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          {COMMUNITY_COPY.feed.title}
        </h1>
        <Button
          render={<Link href="/community/new" />}
          nativeButton={false}
          className="shrink-0 px-3.5 sm:hidden"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{COMMUNITY_COPY.feed.newPostCta}</span>
        </Button>
      </header>

      {/* First column renders on the RIGHT (start) side in RTL desktop layout */}
      <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <CommunitySidebar
          search={search}
          onClearSearch={() => setSearch("")}
          filter={filter}
          onSelectFilter={(nextFilter) =>
            applyQuerySelection(selectedTag, nextFilter)
          }
          selectedPostType={selectedPostType}
          onSelectPostType={handleSelectPostType}
          selectedTag={selectedTag}
          onSelectTag={(nextTag) => applyQuerySelection(nextTag, filter)}
          onClearAllFilters={handleClearAllFilters}
        />

        <div className="flex min-w-0 flex-col gap-4">
          <CommunityFilters
            search={search}
            onSearchChange={setSearch}
            filter={filter}
            onSelectFilter={(nextFilter) =>
              applyQuerySelection(selectedTag, nextFilter)
            }
            selectedPostType={selectedPostType}
            onSelectPostType={handleSelectPostType}
            selectedTag={selectedTag}
            onSelectTag={(nextTag) => applyQuerySelection(nextTag, filter)}
            onClearAllFilters={handleClearAllFilters}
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
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-5 py-10 text-center">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
                <MessagesSquare
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-5"
                />
              </span>
              <h2 className="text-sm font-bold text-foreground sm:text-base">
                {COMMUNITY_COPY.feed.emptyTitle}
              </h2>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearAllFilters}
                >
                  {COMMUNITY_COPY.feed.clearFiltersLabel}
                </Button>
              ) : null}
            </div>
          ) : (
            <section
              aria-label="فهرست گفتگوها"
              className="flex flex-col gap-3"
            >
              {posts.map((post) => (
                <ForumPostCard
                  key={post.id}
                  post={post}
                  isAuthor={Boolean(user && user.id === post.author_id)}
                  liking={likingPostId === post.id}
                  onToggleLike={() => void handleTogglePostLike(post.id)}
                  onSelectTag={(slug) =>
                    applyQuerySelection(
                      selectedTag === slug ? null : slug,
                      filter
                    )
                  }
                />
              ))}

              {hasMore ? (
                <div className="flex justify-center pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loadingMore}
                    onClick={() => void handleLoadMore()}
                    className="min-w-[160px]"
                  >
                    {loadingMore ? "در حال بارگذاری..." : "نمایش گفتگوهای بیشتر"}
                  </Button>
                </div>
              ) : null}
            </section>
          )}
        </div>
      </div>

      <ModalDialog
        open={loginPromptOpen}
        title={COMMUNITY_COPY.feed.loginToLikeTitle}
        onClose={() => setLoginPromptOpen(false)}
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
            {COMMUNITY_COPY.detail.loginToInteractDescription}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLoginPromptOpen(false)}
            >
              {COMMUNITY_COPY.detail.cancelLabel}
            </Button>
            <Button
              render={<Link href="/login?next=/community" />}
              nativeButton={false}
            >
              {COMMUNITY_COPY.detail.loginCta}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </main>
  );
}
