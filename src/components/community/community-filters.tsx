"use client";

import Link from "next/link";
import { Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import {
  COMMUNITY_COPY,
  FORUM_FILTERS,
  FORUM_POST_TYPES,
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
  onClearAllFilters: () => void;
}

const MOBILE_TYPE_TABS: readonly {
  readonly value: ForumPostType | null;
  readonly label: string;
}[] = [
  { value: null, label: COMMUNITY_COPY.feed.allTypesLabel },
  ...FORUM_POST_TYPES.map((item) => ({
    value: item.value,
    label: item.label,
  })),
];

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
  return (
    <div className="flex flex-col gap-2.5">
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
          className="w-[132px] shrink-0 sm:w-40 lg:hidden"
        />

        <Button
          render={<Link href="/community/new" />}
          nativeButton={false}
          className="hidden shrink-0 px-4 sm:inline-flex"
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{COMMUNITY_COPY.feed.newPostCta}</span>
        </Button>
      </div>

      <div
        role="group"
        aria-label="فیلتر نوع گفتگو"
        className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-card p-1 lg:hidden"
      >
        {MOBILE_TYPE_TABS.map((item) => {
          const active = selectedPostType === item.value;
          return (
            <button
              key={item.value ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectPostType(item.value)}
              className={cn(
                "min-h-[44px] min-w-0 rounded-lg px-1 text-[11px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2 sm:text-xs",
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

      {selectedTag ? (
        <div className="flex items-center lg:hidden">
          <button
            type="button"
            onClick={() => onSelectTag(null)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-primary/12 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>#{FORUM_TAG_LABELS[selectedTag] ?? selectedTag}</span>
            <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
