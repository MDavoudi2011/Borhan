"use client";

import {
  Clock,
  FolderGit2,
  GitFork,
  Globe,
  History,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { ProjectTagChip } from "@/components/projects/project-badges";
import {
  PROJECT_SCOPES,
  PROJECT_SORTS,
  PROJECT_TAG_LABELS,
  PROJECT_TAGS,
  PROJECTS_COPY,
} from "@/data/projects";
import type {
  ProjectScopeOption,
  ProjectSortOption,
  ProjectTagSlug,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

const SORT_ICONS: Readonly<Record<ProjectSortOption, typeof Star>> = {
  stars: Star,
  newest: Clock,
  forks: GitFork,
  updated: History,
};

const SCOPE_ICONS: Readonly<Record<ProjectScopeOption, typeof Globe>> = {
  public: Globe,
  mine: FolderGit2,
  starred: Star,
};

export interface ProjectsFilterProps {
  isAuthenticated: boolean;
  sort: ProjectSortOption;
  onSelectSort: (next: ProjectSortOption) => void;
  scope: ProjectScopeOption;
  onSelectScope: (next: ProjectScopeOption) => void;
  selectedTag: ProjectTagSlug | null;
  onSelectTag: (next: ProjectTagSlug | null) => void;
  search: string;
  onClearSearch: () => void;
  onClearAll: () => void;
}

export function ProjectsSidebar({
  isAuthenticated,
  sort,
  onSelectSort,
  scope,
  onSelectScope,
  selectedTag,
  onSelectTag,
  search,
  onClearSearch,
  onClearAll,
}: ProjectsFilterProps) {
  const activeSortLabel =
    sort !== "stars"
      ? PROJECT_SORTS.find((item) => item.value === sort)?.label ?? null
      : null;

  const hasActiveFilters = Boolean(
    sort !== "stars" || scope !== "public" || selectedTag || search.trim()
  );

  return (
    <aside
      aria-label="فیلترهای پروژه‌ها"
      className="hidden lg:sticky lg:top-[84px] lg:block"
    >
      <div className="flex flex-col gap-3">
        {/* Unified static filter menu — never shifts vertically when filters toggle */}
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          <section className="p-3.5">
            <h2 className="mb-2 px-1 text-xs font-bold text-muted-foreground">
              {PROJECTS_COPY.directory.sidebarSortTitle}
            </h2>
            <div className="flex flex-col gap-0.5">
              {PROJECT_SORTS.map((item) => {
                const active = sort === item.value;
                const Icon = SORT_ICONS[item.value];
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectSort(item.value)}
                    className={cn(
                      "flex min-h-[36px] items-center gap-2 rounded-lg px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-primary/10 font-bold text-primary"
                        : "font-medium text-foreground hover:bg-muted"
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={1.9}
                      className={cn(
                        "size-3.5 shrink-0",
                        active ? "text-primary" : "text-muted-foreground"
                      )}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {isAuthenticated ? (
            <section className="p-3.5">
              <h2 className="mb-2 px-1 text-xs font-bold text-muted-foreground">
                {PROJECTS_COPY.directory.scopeTitle}
              </h2>
              <div className="flex flex-col gap-0.5">
                {PROJECT_SCOPES.map((item) => {
                  const active = scope === item.value;
                  const Icon = SCOPE_ICONS[item.value];
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectScope(item.value)}
                      className={cn(
                        "flex min-h-[36px] items-center gap-2 rounded-lg px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "bg-primary/10 font-bold text-primary"
                          : "font-medium text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.9}
                        className={cn(
                          "size-3.5 shrink-0",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section className="p-3.5">
            <h2 className="mb-2 px-1 text-xs font-bold text-muted-foreground">
              {PROJECTS_COPY.directory.tagsTitle}
            </h2>
            <div className="flex flex-wrap gap-1">
              {PROJECT_TAGS.map((tag) => {
                const active = selectedTag === tag.slug;
                return (
                  <ProjectTagChip
                    key={tag.slug}
                    slug={tag.slug}
                    active={active}
                    onClick={() => onSelectTag(active ? null : tag.slug)}
                  />
                );
              })}
            </div>
          </section>
        </div>

        {/* Active filters rendered BELOW the static card so toggling never jumps layout */}
        {hasActiveFilters ? (
          <section className="animate-step-enter flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-foreground">
                {PROJECTS_COPY.directory.activeFiltersTitle}
              </h2>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCcw
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5"
                />
                <span>{PROJECTS_COPY.directory.clearFilters}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {activeSortLabel ? (
                <button
                  type="button"
                  onClick={() => onSelectSort("stars")}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-secondary px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <span>{activeSortLabel}</span>
                  <X
                    aria-hidden="true"
                    strokeWidth={2}
                    className="size-3 text-muted-foreground"
                  />
                </button>
              ) : null}

              {search.trim() ? (
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-secondary px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <span className="max-w-[140px] truncate">{search.trim()}</span>
                  <X
                    aria-hidden="true"
                    strokeWidth={2}
                    className="size-3 text-muted-foreground"
                  />
                </button>
              ) : null}

              {scope !== "public" ? (
                <button
                  type="button"
                  onClick={() => onSelectScope("public")}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-accent px-2.5 text-[11px] font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
                >
                  <span>
                    {PROJECT_SCOPES.find((s) => s.value === scope)?.label}
                  </span>
                  <X aria-hidden="true" strokeWidth={2} className="size-3" />
                </button>
              ) : null}

              {selectedTag ? (
                <button
                  type="button"
                  onClick={() => onSelectTag(null)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-primary/12 px-2.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20"
                >
                  <span>#{PROJECT_TAG_LABELS[selectedTag] ?? selectedTag}</span>
                  <X aria-hidden="true" strokeWidth={2} className="size-3" />
                </button>
              ) : null}
            </div>
          </section>
        ) : null}
      </div>
    </aside>
  );
}
