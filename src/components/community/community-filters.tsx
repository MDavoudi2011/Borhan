"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { CommunityFilterPanelContent } from "@/components/community/community-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COMMUNITY_COPY } from "@/data/community";
import { toPersianDigits } from "@/lib/format";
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
  onClearAllFilters: () => void;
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
  onClearAllFilters,
}: CommunityFiltersProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeFacetCount =
    (filter !== "latest" ? 1 : 0) +
    (selectedPostType ? 1 : 0) +
    (selectedTag ? 1 : 0);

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

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={COMMUNITY_COPY.feed.filtersButtonLabel}
          className={cn(
            "relative inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors lg:hidden",
            mobileOpen || activeFacetCount > 0
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-input bg-card text-foreground hover:bg-muted"
          )}
        >
          <SlidersHorizontal aria-hidden="true" strokeWidth={1.9} className="size-4" />
          <span className="hidden sm:inline">
            {COMMUNITY_COPY.feed.filtersButtonLabel}
          </span>
          {activeFacetCount > 0 ? (
            <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {toPersianDigits(activeFacetCount)}
            </span>
          ) : null}
        </button>

        <Button
          render={<Link href="/community/new" />}
          nativeButton={false}
          className="hidden shrink-0 px-4 sm:inline-flex"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{COMMUNITY_COPY.feed.newPostCta}</span>
        </Button>
      </div>

      {mobileOpen ? (
        <div className="animate-step-enter lg:hidden">
          <CommunityFilterPanelContent
            search={search}
            onClearSearch={() => onSearchChange("")}
            filter={filter}
            onSelectFilter={onSelectFilter}
            selectedPostType={selectedPostType}
            onSelectPostType={onSelectPostType}
            selectedTag={selectedTag}
            onSelectTag={onSelectTag}
            onClearAllFilters={() => {
              onClearAllFilters();
              setMobileOpen(false);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
