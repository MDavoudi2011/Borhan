"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FolderGit2,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ProjectCard } from "@/components/projects/project-card";
import {
  ProjectsFilterContent,
  ProjectsSidebar,
} from "@/components/projects/projects-sidebar";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { ProjectsCardsSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { PROJECT_SORTS, PROJECTS_COPY } from "@/data/projects";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { toPersianDigits } from "@/lib/format";
import { fetchProjects, toggleProjectStar } from "@/lib/projects/client";
import { PROJECT_TAG_SLUGS } from "@/lib/projects/schemas";
import type {
  ProjectListItem,
  ProjectScopeOption,
  ProjectSortOption,
  ProjectTagSlug,
} from "@/lib/projects/types";

function parseInitialScope(raw: string | null): ProjectScopeOption {
  if (raw === "mine" || raw === "starred") return raw;
  return "public";
}

function parseInitialTag(raw: string | null): ProjectTagSlug | null {
  if (!raw) return null;
  return PROJECT_TAG_SLUGS.includes(raw as ProjectTagSlug)
    ? (raw as ProjectTagSlug)
    : null;
}

export function ProjectsDirectory() {
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [scope, setScope] = useState<ProjectScopeOption>(() =>
    parseInitialScope(searchParams.get("scope"))
  );
  const [selectedTag, setSelectedTag] = useState<ProjectTagSlug | null>(() =>
    parseInitialTag(searchParams.get("tag"))
  );
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<ProjectSortOption>("stars");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [starringId, setStarringId] = useState<string | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const effectiveScope: ProjectScopeOption =
    !user && (scope === "mine" || scope === "starred") ? "public" : scope;
  const cacheKey = `projects:list:${effectiveScope}:${selectedTag ?? "all"}:${verifiedOnly}:${sort}:${debouncedSearch.toLowerCase()}`;
  const cachedInitial = getAppCache<ProjectListItem[]>(cacheKey);

  const [projects, setProjects] = useState<ProjectListItem[]>(
    cachedInitial ?? []
  );
  const [loading, setLoading] = useState(!cachedInitial);
  const [error, setError] = useState(false);

  function applyFilterState(
    nextScope: ProjectScopeOption,
    nextTag: ProjectTagSlug | null,
    nextVerified: boolean,
    nextSort: ProjectSortOption,
    nextSearch: string
  ): void {
    const nextEffScope: ProjectScopeOption =
      !user && (nextScope === "mine" || nextScope === "starred")
        ? "public"
        : nextScope;
    const nextKey = `projects:list:${nextEffScope}:${nextTag ?? "all"}:${nextVerified}:${nextSort}:${nextSearch.trim().toLowerCase()}`;
    const cached = getAppCache<ProjectListItem[]>(nextKey);

    setScope(nextScope);
    setSelectedTag(nextTag);
    setVerifiedOnly(nextVerified);
    setSort(nextSort);
    setError(false);

    if (cached) {
      setProjects(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
  }

  useEffect(() => {
    let active = true;
    const hasCached = Boolean(getAppCache<ProjectListItem[]>(cacheKey));

    fetchProjects({
      scope: effectiveScope,
      tag: selectedTag,
      verifiedOnly,
      search: debouncedSearch,
      sort,
      limit: 40,
    })
      .then((items) => {
        if (!active) return;
        setAppCache(cacheKey, items);
        setProjects(items);
        setError(false);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        if (!hasCached) setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    cacheKey,
    effectiveScope,
    selectedTag,
    verifiedOnly,
    debouncedSearch,
    sort,
    reloadTick,
  ]);

  function handleClearAll(): void {
    setSearch("");
    setDebouncedSearch("");
    applyFilterState("public", null, false, sort, "");
  }

  async function handleStar(projectId: string): Promise<void> {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setStarringId(projectId);
    try {
      const res = await toggleProjectStar(projectId);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                viewer_starred: res.starred,
                stars_count: res.stars_count,
              }
            : p
        )
      );
    } catch {
      // Ignore transient star failures safely
    } finally {
      setStarringId(null);
    }
  }

  const filterProps = {
    isAuthenticated: Boolean(user),
    scope: effectiveScope,
    onSelectScope: (next: ProjectScopeOption) =>
      applyFilterState(next, selectedTag, verifiedOnly, sort, debouncedSearch),
    verifiedOnly,
    onToggleVerified: (next: boolean) =>
      applyFilterState(scope, selectedTag, next, sort, debouncedSearch),
    selectedTag,
    onSelectTag: (next: ProjectTagSlug | null) =>
      applyFilterState(scope, next, verifiedOnly, sort, debouncedSearch),
    search,
    onClearSearch: () => {
      setSearch("");
      setDebouncedSearch("");
      applyFilterState(scope, selectedTag, verifiedOnly, sort, "");
    },
    onClearAll: handleClearAll,
  };

  const activeFilterCount =
    (effectiveScope !== "public" ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (selectedTag ? 1 : 0);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {PROJECTS_COPY.directory.title}
        </h1>

        <Button
          render={<Link href="/projects/new" />}
          nativeButton={false}
          className="px-4"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{PROJECTS_COPY.directory.newProjectCta}</span>
        </Button>
      </header>

      <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <ProjectsSidebar {...filterProps} />

        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="relative min-w-0 flex-1">
              {search.trim() !== debouncedSearch ? (
                <Loader2
                  aria-hidden="true"
                  strokeWidth={2}
                  className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-primary"
                />
              ) : (
                <Search
                  aria-hidden="true"
                  strokeWidth={1.85}
                  className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
              )}
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={PROJECTS_COPY.directory.searchPlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-input bg-card ps-10 pe-9 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25 sm:text-sm"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setDebouncedSearch("");
                  }}
                  aria-label={PROJECTS_COPY.directory.searchClearAria}
                  className="absolute end-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
                </button>
              ) : null}
            </div>

            <CustomSelect<ProjectSortOption>
              value={sort}
              options={PROJECT_SORTS}
              onChange={(next) =>
                applyFilterState(scope, selectedTag, verifiedOnly, next, debouncedSearch)
              }
              ariaLabel={PROJECTS_COPY.directory.sortAria}
              className="w-[132px] shrink-0 sm:w-40"
            />

            <Button
              type="button"
              variant="outline"
              onClick={() => setMobileFilterOpen(true)}
              aria-label={PROJECTS_COPY.directory.filtersButton}
              className="min-h-[44px] shrink-0 px-3 lg:hidden"
            >
              <SlidersHorizontal
                aria-hidden="true"
                strokeWidth={1.9}
                className="size-4"
              />
              {activeFilterCount > 0 ? (
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                  {toPersianDigits(activeFilterCount)}
                </span>
              ) : null}
            </Button>
          </div>

          {loading ? (
            <ProjectsCardsSkeleton />
          ) : error ? (
            <RetryErrorCard
              title={PROJECTS_COPY.directory.loadErrorTitle}
              description={PROJECTS_COPY.directory.loadErrorDescription}
              onRetry={() => {
                setError(false);
                setLoading(true);
                setReloadTick((prev) => prev + 1);
              }}
            />
          ) : projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
              <FolderGit2
                aria-hidden="true"
                strokeWidth={1.6}
                className="size-8 text-muted-foreground/70"
              />
              <p className="text-sm font-semibold text-foreground">
                {PROJECTS_COPY.directory.emptyTitle}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  starring={starringId === project.id}
                  onStar={(id) => void handleStar(id)}
                  onSelectTag={(slug) =>
                    applyFilterState(
                      scope,
                      selectedTag === slug ? null : slug,
                      verifiedOnly,
                      sort,
                      debouncedSearch
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <ModalDialog
        open={mobileFilterOpen}
        title={PROJECTS_COPY.directory.filtersButton}
        onClose={() => setMobileFilterOpen(false)}
      >
        <ProjectsFilterContent {...filterProps} />
      </ModalDialog>

      <ModalDialog
        open={loginPromptOpen}
        title={PROJECTS_COPY.directory.loginPromptTitle}
        onClose={() => setLoginPromptOpen(false)}
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
            {PROJECTS_COPY.directory.loginPromptDescription}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLoginPromptOpen(false)}
            >
              {PROJECTS_COPY.directory.cancel}
            </Button>
            <Button
              render={<Link href="/login?next=/projects" />}
              nativeButton={false}
            >
              {PROJECTS_COPY.directory.loginCta}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </main>
  );
}
