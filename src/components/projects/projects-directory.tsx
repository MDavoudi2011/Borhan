"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FolderGit2, Plus } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectsFilters } from "@/components/projects/projects-filters";
import { ProjectsSidebar } from "@/components/projects/projects-sidebar";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { ProjectsCardsSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { PROJECTS_COPY } from "@/data/projects";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { buildProjectsListCacheKey } from "@/lib/projects/cache-key";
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
  const userId = user?.id ?? null;

  const [scope, setScope] = useState<ProjectScopeOption>(() =>
    parseInitialScope(searchParams.get("scope"))
  );
  const [selectedTag, setSelectedTag] = useState<ProjectTagSlug | null>(() =>
    parseInitialTag(searchParams.get("tag"))
  );
  const [sort, setSort] = useState<ProjectSortOption>("stars");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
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
  const cacheKey = buildProjectsListCacheKey(
    userId,
    effectiveScope,
    selectedTag,
    sort,
    debouncedSearch
  );
  const cachedInitial = getAppCache<ProjectListItem[]>(cacheKey);

  const [projects, setProjects] = useState<ProjectListItem[]>(
    cachedInitial ?? []
  );
  const [projectsKey, setProjectsKey] = useState(cacheKey);
  const [loading, setLoading] = useState(!cachedInitial);
  const [error, setError] = useState(false);

  const visibleProjects =
    projectsKey === cacheKey ? projects : (cachedInitial ?? []);
  const visibleLoading =
    projectsKey === cacheKey ? loading : !cachedInitial;
  const visibleError = projectsKey === cacheKey ? error : false;

  function applyFilterState(
    nextScope: ProjectScopeOption,
    nextTag: ProjectTagSlug | null,
    nextSort: ProjectSortOption,
    nextSearch: string
  ): void {
    const nextEffScope: ProjectScopeOption =
      !user && (nextScope === "mine" || nextScope === "starred")
        ? "public"
        : nextScope;
    const nextKey = buildProjectsListCacheKey(
      userId,
      nextEffScope,
      nextTag,
      nextSort,
      nextSearch
    );
    const cached = getAppCache<ProjectListItem[]>(nextKey);

    setScope(nextScope);
    setSelectedTag(nextTag);
    setSort(nextSort);
    setError(false);

    if (cached) {
      setProjects(cached);
      setProjectsKey(nextKey);
      setLoading(false);
    } else {
      setProjects([]);
      setProjectsKey(nextKey);
      setLoading(true);
    }
  }

  useEffect(() => {
    if (effectiveScope !== "public" && !userId) return;

    let active = true;
    const cached = getAppCache<ProjectListItem[]>(cacheKey);

    fetchProjects({
      scope: effectiveScope,
      tag: selectedTag,
      search: debouncedSearch,
      sort,
      limit: 40,
    })
      .then((items) => {
        if (!active) return;
        setAppCache(cacheKey, items);
        setProjects(items);
        setProjectsKey(cacheKey);
        setError(false);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setProjects(cached ?? []);
        setProjectsKey(cacheKey);
        setError(!cached);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    cacheKey,
    effectiveScope,
    selectedTag,
    debouncedSearch,
    sort,
    reloadTick,
    userId,
  ]);

  function handleClearAll(): void {
    setSearch("");
    setDebouncedSearch("");
    applyFilterState("public", null, "stars", "");
  }

  async function handleStar(projectId: string): Promise<void> {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setStarringId(projectId);
    try {
      const res = await toggleProjectStar(projectId);
      setProjects((prev) => {
        const next = prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                viewer_starred: res.starred,
                stars_count: res.stars_count,
              }
            : p
        );
        setAppCache(cacheKey, next);
        return next;
      });
    } catch {
      // Ignore transient star failures safely
    } finally {
      setStarringId(null);
    }
  }

  const hasActiveFilters = Boolean(
    effectiveScope !== "public" || selectedTag || sort !== "stars" || search.trim()
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          {PROJECTS_COPY.directory.title}
        </h1>

        <Button
          render={<Link href="/projects/new" />}
          nativeButton={false}
          className="shrink-0 px-3.5 sm:hidden"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{PROJECTS_COPY.directory.newProjectCta}</span>
        </Button>
      </header>

      {/* First column renders on the RIGHT (start) side in RTL desktop layout */}
      <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <ProjectsSidebar
          isAuthenticated={Boolean(user)}
          sort={sort}
          onSelectSort={(next) =>
            applyFilterState(scope, selectedTag, next, debouncedSearch)
          }
          scope={effectiveScope}
          onSelectScope={(next) =>
            applyFilterState(next, selectedTag, sort, debouncedSearch)
          }
          selectedTag={selectedTag}
          onSelectTag={(next) =>
            applyFilterState(scope, next, sort, debouncedSearch)
          }
          search={search}
          onClearSearch={() => {
            setSearch("");
            setDebouncedSearch("");
            applyFilterState(scope, selectedTag, sort, "");
          }}
          onClearAll={handleClearAll}
        />

        <div className="flex min-w-0 flex-col gap-4">
          <ProjectsFilters
            isAuthenticated={Boolean(user)}
            search={search}
            isSearching={search.trim() !== debouncedSearch}
            onSearchChange={setSearch}
            sort={sort}
            onSelectSort={(next) =>
              applyFilterState(scope, selectedTag, next, debouncedSearch)
            }
            scope={effectiveScope}
            onSelectScope={(next) =>
              applyFilterState(next, selectedTag, sort, debouncedSearch)
            }
            selectedTag={selectedTag}
            onSelectTag={(next) =>
              applyFilterState(scope, next, sort, debouncedSearch)
            }
          />

          {visibleLoading ? (
            <ProjectsCardsSkeleton />
          ) : visibleError ? (
            <RetryErrorCard
              title={PROJECTS_COPY.directory.loadErrorTitle}
              description={PROJECTS_COPY.directory.loadErrorDescription}
              onRetry={() => {
                setError(false);
                setLoading(true);
                setReloadTick((prev) => prev + 1);
              }}
            />
          ) : visibleProjects.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-5 py-10 text-center">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
                <FolderGit2
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-5"
                />
              </span>
              <h2 className="text-sm font-bold text-foreground sm:text-base">
                {PROJECTS_COPY.directory.emptyTitle}
              </h2>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearAll}
                >
                  {PROJECTS_COPY.directory.clearFilters}
                </Button>
              ) : null}
            </div>
          ) : (
            <section
              aria-label="فهرست پروژه‌ها"
              className="flex flex-col gap-3"
            >
              {visibleProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  starring={starringId === project.id}
                  onStar={(id) => void handleStar(id)}
                  onSelectTag={(slug) =>
                    applyFilterState(
                      scope,
                      selectedTag === slug ? null : slug,
                      sort,
                      debouncedSearch
                    )
                  }
                />
              ))}
            </section>
          )}
        </div>
      </div>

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
