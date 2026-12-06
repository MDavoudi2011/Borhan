"use client";

import { Search, X } from "lucide-react";
import { ForumTagChip } from "@/components/community/forum-badges";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import {
  COMMUNITY_COPY,
  FORUM_FILTERS,
  FORUM_POST_TYPES,
  FORUM_POST_TYPE_LABELS,
  FORUM_TAGS,
  FORUM_TAG_LABELS,
} from "@/data/community";
import type {
  ForumFeedFilter,
  ForumPostType,
  ForumTagSlug,
} from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface CommunityFiltersProps {
  search: string;
  onSearchChange: (next: string) => void;
  filter: ForumFeedFilter;
  onSelectFilter: (next: ForumFeedFilter) => void;
  selectedPostType: ForumPostType | null;
  onSelectPostType: (next: ForumPostType | null) => void;
  selectedTag: ForumTagSlug | null;
  onSelectTag: (next: ForumTagSlug | null) => void;
}

export function CommunityFilters({
  search,
  onSearchChange,
  filter,
  onSelectFilter,
  selectedPostType,
  onSelectPostType,
  selectedTag,
  onSelectTag,
}: CommunityFiltersProps) {
  const hasFacetFilters = Boolean(selectedPostType || selectedTag);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            strokeWidth={1.75}
            className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
          />
          <Input
            type="text"
            inputMode="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={COMMUNITY_COPY.feed.searchPlaceholder}
            aria-label={COMMUNITY_COPY.feed.searchPlaceholder}
            className="ps-10 pe-10"
          />
          {search ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={COMMUNITY_COPY.feed.searchClearLabel}
              className="absolute inset-y-0 end-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-e-lg text-muted-foreground transition-colors hover:text-foreground"
            >
              <X aria-hidden="true" strokeWidth={1.85} className="size-4" />
            </button>
          ) : null}
        </div>

        <CustomSelect
          value={filter}
          options={FORUM_FILTERS}
          onChange={onSelectFilter}
          ariaLabel={COMMUNITY_COPY.feed.sortAriaLabel}
          className="w-[132px] shrink-0 sm:w-44"
        />
      </div>

      {/* Mobile-only compact horizontal bar for post types & topic #tags */}
      <div
        role="group"
        aria-label="فیلتر نوع گفتگو و موضوعات"
        className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={() => onSelectPostType(null)}
          aria-pressed={selectedPostType === null}
          className={cn(
            "inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            selectedPostType === null
              ? "bg-primary text-primary-foreground"
              : "bg-secondary/75 text-muted-foreground hover:text-foreground"
          )}
        >
          {COMMUNITY_COPY.feed.allTagsLabel}
        </button>

        {FORUM_POST_TYPES.map((item) => {
          const active = selectedPostType === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onSelectPostType(active ? null : item.value)}
              aria-pressed={active}
              className={cn(
                "inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/75 text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          );
        })}

        <span
          aria-hidden="true"
          className="mx-1 h-4 w-px shrink-0 bg-border"
        />

        {FORUM_TAGS.map((tag) => {
          const active = selectedTag === tag.slug;
          return (
            <span key={tag.slug} className="shrink-0 whitespace-nowrap">
              <ForumTagChip
                slug={tag.slug}
                active={active}
                onClick={() => onSelectTag(active ? null : tag.slug)}
              />
            </span>
          );
        })}
      </div>

      {hasFacetFilters ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {selectedPostType ? (
            <button
              type="button"
              onClick={() => onSelectPostType(null)}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-accent px-3 font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
            >
              <span>{FORUM_POST_TYPE_LABELS[selectedPostType]}</span>
              <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
            </button>
          ) : null}

          {selectedTag ? (
            <button
              type="button"
              onClick={() => onSelectTag(null)}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-primary/12 px-3 font-semibold text-primary transition-colors hover:bg-primary/20"
            >
              <span>#{FORUM_TAG_LABELS[selectedTag] ?? selectedTag}</span>
              <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              onSelectPostType(null);
              onSelectTag(null);
            }}
            className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {COMMUNITY_COPY.feed.resetFilters}
          </button>
        </div>
      ) : null}
    </div>
  );
}
