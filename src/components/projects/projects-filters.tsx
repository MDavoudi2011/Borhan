"use client";

import Link from "next/link";
import { Loader2, Plus, Search, X } from "lucide-react";
import { ProjectTagChip } from "@/components/projects/project-badges";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import {
  PROJECT_SCOPES,
  PROJECT_SORTS,
  PROJECT_TAGS,
  PROJECTS_COPY,
} from "@/data/projects";
import type {
  ProjectScopeOption,
  ProjectSortOption,
  ProjectTagSlug,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

export interface ProjectsFiltersProps {
  isAuthenticated: boolean;
  search: string;
  isSearching: boolean;
  onSearchChange: (next: string) => void;
  sort: ProjectSortOption;
  onSelectSort: (next: ProjectSortOption) => void;
  scope: ProjectScopeOption;
  onSelectScope: (next: ProjectScopeOption) => void;
  selectedTag: ProjectTagSlug | null;
  onSelectTag: (next: ProjectTagSlug | null) => void;
}

export function ProjectsFilters({
  isAuthenticated,
  search,
  isSearching,
  onSearchChange,
  sort,
  onSelectSort,
  scope,
  onSelectScope,
  selectedTag,
  onSelectTag,
}: ProjectsFiltersProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="relative min-w-0 flex-1">
          {isSearching ? (
            <Loader2
              aria-hidden="true"
              strokeWidth={2}
              className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 animate-spin text-primary"
            />
          ) : (
            <Search
              aria-hidden="true"
              strokeWidth={1.75}
              className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
            />
          )}
          <Input
            type="text"
            inputMode="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={PROJECTS_COPY.directory.searchPlaceholder}
            aria-label={PROJECTS_COPY.directory.searchPlaceholder}
            className="ps-10 pe-10"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={PROJECTS_COPY.directory.searchClearAria}
              className="absolute inset-y-0 end-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-e-lg text-muted-foreground transition-colors hover:text-foreground"
            >
              <X aria-hidden="true" strokeWidth={1.85} className="size-4" />
            </button>
          ) : null}
        </div>

        <CustomSelect<ProjectSortOption>
          value={sort}
          options={PROJECT_SORTS}
          onChange={onSelectSort}
          ariaLabel={PROJECTS_COPY.directory.sortAria}
          className="w-[132px] shrink-0 sm:w-40 lg:hidden"
        />

        <Button
          render={<Link href="/projects/new" />}
          nativeButton={false}
          className="hidden shrink-0 px-4 sm:inline-flex"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{PROJECTS_COPY.directory.newProjectCta}</span>
        </Button>
      </div>

      {isAuthenticated ? (
        <div
          role="group"
          aria-label={PROJECTS_COPY.directory.scopeTitle}
          className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1 lg:hidden"
        >
          {PROJECT_SCOPES.map((item) => {
            const active = scope === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectScope(item.value)}
                className={cn(
                  "min-h-[44px] min-w-0 rounded-lg px-1.5 text-[11px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2 sm:text-xs",
                  active
                    ? "bg-primary font-bold text-primary-foreground shadow-xs"
                    : "font-semibold text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div
        aria-label={PROJECTS_COPY.directory.tagsTitle}
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden"
      >
        {PROJECT_TAGS.map((tag) => {
          const active = selectedTag === tag.slug;
          return (
            <div key={tag.slug} className="shrink-0">
              <ProjectTagChip
                slug={tag.slug}
                active={active}
                onClick={() => onSelectTag(active ? null : tag.slug)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

