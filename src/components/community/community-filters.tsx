"use client";

import { Search, X } from "lucide-react";
import { COMMUNITY_COPY, FORUM_FILTERS, FORUM_TAGS } from "@/data/community";
import type { ForumFeedFilter, ForumTagSlug } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface CommunityFiltersProps {
  search: string;
  onSearchChange: (next: string) => void;
  selectedTag: ForumTagSlug | null;
  onSelectTag: (next: ForumTagSlug | null) => void;
  filter: ForumFeedFilter;
  onSelectFilter: (next: ForumFeedFilter) => void;
}

export function CommunityFilters({
  search,
  onSearchChange,
  selectedTag,
  onSelectTag,
  filter,
  onSelectFilter,
}: CommunityFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search
          aria-hidden="true"
          strokeWidth={1.85}
          className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={COMMUNITY_COPY.feed.searchPlaceholder}
          aria-label={COMMUNITY_COPY.feed.searchPlaceholder}
          className="min-h-[44px] w-full rounded-xl border border-input bg-card ps-10 pe-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
        />
        {search ? (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label={COMMUNITY_COPY.feed.searchClearLabel}
            className="absolute end-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X aria-hidden="true" strokeWidth={2} className="size-4" />
          </button>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="فیلتر برچسب‌ها"
        className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={() => onSelectTag(null)}
          aria-pressed={selectedTag === null}
          className={cn(
            "inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            selectedTag === null
              ? "border-primary-border bg-primary text-primary-foreground"
              : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          {COMMUNITY_COPY.feed.allTagsLabel}
        </button>

        {FORUM_TAGS.map((tag) => {
          const active = selectedTag === tag.slug;
          return (
            <button
              key={tag.slug}
              type="button"
              onClick={() => onSelectTag(active ? null : tag.slug)}
              aria-pressed={active}
              className={cn(
                "inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary-border bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {tag.label}
            </button>
          );
        })}
      </div>

      <div
        role="tablist"
        aria-label="مرتب‌سازی گفتگوها"
        className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-secondary/60 p-1"
      >
        {FORUM_FILTERS.map((item) => {
          const active = filter === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectFilter(item.value)}
              className={cn(
                "min-h-[38px] rounded-lg px-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3 sm:text-xs",
                active
                  ? "bg-card text-primary shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

