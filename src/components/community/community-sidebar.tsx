"use client";

import {
  HelpCircle,
  Layers,
  MessagesSquare,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { ForumTagChip } from "@/components/community/forum-badges";
import {
  COMMUNITY_COPY,
  FORUM_POST_TYPES,
  FORUM_POST_TYPE_LABELS,
  FORUM_TAGS,
  FORUM_TAG_LABELS,
} from "@/data/community";
import type { ForumPostType, ForumTagSlug } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Readonly<Record<ForumPostType, typeof HelpCircle>> = {
  question: HelpCircle,
  theorem: Sparkles,
  discussion: MessagesSquare,
};

export interface CommunityFilterPanelProps {
  search: string;
  onClearSearch: () => void;
  selectedPostType: ForumPostType | null;
  onSelectPostType: (next: ForumPostType | null) => void;
  selectedTag: ForumTagSlug | null;
  onSelectTag: (next: ForumTagSlug | null) => void;
  onClearAllFilters: () => void;
}

export function CommunityFilterPanelContent({
  search,
  onClearSearch,
  selectedPostType,
  onSelectPostType,
  selectedTag,
  onSelectTag,
  onClearAllFilters,
}: CommunityFilterPanelProps) {
  const hasActiveFilters = Boolean(
    selectedPostType || selectedTag || search.trim()
  );

  return (
    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {hasActiveFilters ? (
        <section className="flex flex-col gap-2.5 bg-secondary/35 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-foreground">
              {COMMUNITY_COPY.feed.activeFiltersTitle}
            </h2>
            <button
              type="button"
              onClick={onClearAllFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw aria-hidden="true" strokeWidth={2} className="size-3.5" />
              <span>{COMMUNITY_COPY.feed.clearFiltersLabel}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {search.trim() ? (
              <button
                type="button"
                onClick={onClearSearch}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-card px-2.5 text-[11px] font-medium text-foreground ring-1 ring-border transition-colors hover:bg-muted"
              >
                <span className="max-w-[140px] truncate">{search.trim()}</span>
                <X aria-hidden="true" strokeWidth={2} className="size-3 text-muted-foreground" />
              </button>
            ) : null}

            {selectedPostType ? (
              <button
                type="button"
                onClick={() => onSelectPostType(null)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-accent px-2.5 text-[11px] font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
              >
                <span>{FORUM_POST_TYPE_LABELS[selectedPostType]}</span>
                <X aria-hidden="true" strokeWidth={2} className="size-3" />
              </button>
            ) : null}

            {selectedTag ? (
              <button
                type="button"
                onClick={() => onSelectTag(null)}
                className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-primary/12 px-2.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20"
              >
                <span>#{FORUM_TAG_LABELS[selectedTag] ?? selectedTag}</span>
                <X aria-hidden="true" strokeWidth={2} className="size-3" />
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="p-4">
        <h2 className="mb-2.5 px-1 text-xs font-bold text-muted-foreground">
          {COMMUNITY_COPY.feed.sidebarTypesTitle}
        </h2>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onSelectPostType(null)}
            aria-pressed={selectedPostType === null}
            className={cn(
              "flex min-h-[40px] items-center gap-2.5 rounded-xl px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selectedPostType === null
                ? "bg-primary/10 font-bold text-primary"
                : "font-medium text-foreground hover:bg-muted"
            )}
          >
            <Layers
              aria-hidden="true"
              strokeWidth={1.9}
              className={cn(
                "size-4 shrink-0",
                selectedPostType === null ? "text-primary" : "text-muted-foreground"
              )}
            />
            <span>{COMMUNITY_COPY.feed.allTypesLabel}</span>
          </button>

          {FORUM_POST_TYPES.map((item) => {
            const active = selectedPostType === item.value;
            const Icon = TYPE_ICONS[item.value];
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onSelectPostType(active ? null : item.value)}
                aria-pressed={active}
                className={cn(
                  "flex min-h-[40px] items-center gap-2.5 rounded-xl px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary/10 font-bold text-primary"
                    : "font-medium text-foreground hover:bg-muted"
                )}
              >
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.9}
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="p-4">
        <h2 className="mb-2.5 px-1 text-xs font-bold text-muted-foreground">
          {COMMUNITY_COPY.feed.sidebarTagsTitle}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {FORUM_TAGS.map((tag) => {
            const active = selectedTag === tag.slug;
            return (
              <ForumTagChip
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

export function CommunitySidebar(props: CommunityFilterPanelProps) {
  return (
    <aside
      aria-label="فیلترهای انجمن"
      className="hidden lg:sticky lg:top-[84px] lg:block"
    >
      <CommunityFilterPanelContent {...props} />
    </aside>
  );
}
