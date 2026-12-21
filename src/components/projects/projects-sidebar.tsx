"use client";

import {
  CheckCircle2,
  FolderGit2,
  Globe,
  Layers,
  RotateCcw,
  Star,
  X,
} from "lucide-react";
import { ProjectTagChip } from "@/components/projects/project-badges";
import {
  PROJECT_SCOPES,
  PROJECT_TAG_LABELS,
  PROJECT_TAGS,
  PROJECTS_COPY,
} from "@/data/projects";
import type { ProjectScopeOption, ProjectTagSlug } from "@/lib/projects/types";
import { cn } from "@/lib/utils";

const SCOPE_ICONS: Readonly<Record<ProjectScopeOption, typeof Globe>> = {
  public: Globe,
  mine: FolderGit2,
  starred: Star,
};

export interface ProjectsFilterProps {
  isAuthenticated: boolean;
  scope: ProjectScopeOption;
  onSelectScope: (next: ProjectScopeOption) => void;
  verifiedOnly: boolean;
  onToggleVerified: (next: boolean) => void;
  selectedTag: ProjectTagSlug | null;
  onSelectTag: (next: ProjectTagSlug | null) => void;
  search: string;
  onClearSearch: () => void;
  onClearAll: () => void;
}

export function ProjectsFilterContent({
  isAuthenticated,
  scope,
  onSelectScope,
  verifiedOnly,
  onToggleVerified,
  selectedTag,
  onSelectTag,
  search,
  onClearSearch,
  onClearAll,
}: ProjectsFilterProps) {
  const hasActiveFilters = Boolean(
    scope !== "public" || verifiedOnly || selectedTag || search.trim()
  );

  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {hasActiveFilters ? (
        <section className="flex flex-col gap-2.5 bg-secondary/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-foreground">
              {PROJECTS_COPY.directory.activeFiltersTitle}
            </h2>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
            >
              <RotateCcw aria-hidden="true" strokeWidth={2} className="size-3.5" />
              <span>{PROJECTS_COPY.directory.clearFilters}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {scope !== "public" ? (
              <button
                type="button"
                onClick={() => onSelectScope("public")}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-secondary px-2.5 text-[11px] font-semibold text-foreground hover:bg-muted"
              >
                <span>
                  {PROJECT_SCOPES.find((s) => s.value === scope)?.label}
                </span>
                <X aria-hidden="true" strokeWidth={2} className="size-3" />
              </button>
            ) : null}

            {verifiedOnly ? (
              <button
                type="button"
                onClick={() => onToggleVerified(false)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-success-surface px-2.5 text-[11px] font-semibold text-success-foreground"
              >
                <span>{PROJECTS_COPY.directory.statusVerified}</span>
                <X aria-hidden="true" strokeWidth={2} className="size-3" />
              </button>
            ) : null}

            {selectedTag ? (
              <button
                type="button"
                onClick={() => onSelectTag(null)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-primary/12 px-2.5 text-[11px] font-semibold text-primary"
              >
                <span>#{PROJECT_TAG_LABELS[selectedTag] ?? selectedTag}</span>
                <X aria-hidden="true" strokeWidth={2} className="size-3" />
              </button>
            ) : null}

            {search.trim() ? (
              <button
                type="button"
                onClick={onClearSearch}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-secondary px-2.5 text-[11px] font-medium text-foreground"
              >
                <span className="max-w-[130px] truncate">{search.trim()}</span>
                <X aria-hidden="true" strokeWidth={2} className="size-3" />
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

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
                    "flex min-h-[38px] items-center gap-2 rounded-lg px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
          {PROJECTS_COPY.directory.statusTitle}
        </h2>
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            aria-pressed={!verifiedOnly}
            onClick={() => onToggleVerified(false)}
            className={cn(
              "flex min-h-[38px] items-center gap-2 rounded-lg px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              !verifiedOnly
                ? "bg-primary/10 font-bold text-primary"
                : "font-medium text-foreground hover:bg-muted"
            )}
          >
            <Layers
              aria-hidden="true"
              strokeWidth={1.9}
              className={cn(
                "size-3.5 shrink-0",
                !verifiedOnly ? "text-primary" : "text-muted-foreground"
              )}
            />
            <span>{PROJECTS_COPY.directory.statusAll}</span>
          </button>

          <button
            type="button"
            aria-pressed={verifiedOnly}
            onClick={() => onToggleVerified(true)}
            className={cn(
              "flex min-h-[38px] items-center gap-2 rounded-lg px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              verifiedOnly
                ? "bg-success-surface font-bold text-success-foreground"
                : "font-medium text-foreground hover:bg-muted"
            )}
          >
            <CheckCircle2
              aria-hidden="true"
              strokeWidth={1.9}
              className={cn(
                "size-3.5 shrink-0",
                verifiedOnly ? "text-success" : "text-muted-foreground"
              )}
            />
            <span>{PROJECTS_COPY.directory.statusVerified}</span>
          </button>
        </div>
      </section>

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
  );
}

export function ProjectsSidebar(props: ProjectsFilterProps) {
  return (
    <aside
      aria-label="فیلترهای پروژه‌ها"
      className="hidden lg:sticky lg:top-[84px] lg:block"
    >
      <ProjectsFilterContent {...props} />
    </aside>
  );
}
