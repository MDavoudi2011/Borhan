"use client";

import {
  Award,
  HelpCircle,
  Layers,
  MessagesSquare,
  Sparkles,
} from "lucide-react";
import { ForumTagChip } from "@/components/community/forum-badges";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  COMMUNITY_COPY,
  FORUM_POST_TYPES,
  FORUM_TAGS,
} from "@/data/community";
import { toPersianDigits } from "@/lib/format";
import type {
  ForumContributorRow,
  ForumPostType,
  ForumTagSlug,
} from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Readonly<Record<ForumPostType, typeof HelpCircle>> = {
  question: HelpCircle,
  theorem: Sparkles,
  discussion: MessagesSquare,
};

export interface CommunitySidebarProps {
  selectedPostType: ForumPostType | null;
  onSelectPostType: (next: ForumPostType | null) => void;
  selectedTag: ForumTagSlug | null;
  onSelectTag: (next: ForumTagSlug | null) => void;
  contributors: readonly ForumContributorRow[];
  loadingContributors: boolean;
}

export function CommunitySidebar({
  selectedPostType,
  onSelectPostType,
  selectedTag,
  onSelectTag,
  contributors,
  loadingContributors,
}: CommunitySidebarProps) {
  return (
    <aside
      aria-label="فیلترهای انجمن و مشارکت‌کنندگان"
      className="hidden lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4"
    >
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-2.5 px-1 text-xs font-bold text-muted-foreground">
          {COMMUNITY_COPY.feed.sidebarTypesTitle}
        </h2>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onSelectPostType(null)}
            aria-pressed={selectedPostType === null}
            className={cn(
              "flex min-h-[38px] items-center gap-2.5 rounded-xl px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selectedPostType === null
                ? "bg-accent/80 font-bold text-accent-foreground"
                : "font-medium text-foreground hover:bg-muted"
            )}
          >
            <Layers
              aria-hidden="true"
              strokeWidth={1.9}
              className="size-4 shrink-0 text-primary"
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
                  "flex min-h-[38px] items-center gap-2.5 rounded-xl px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-accent/80 font-bold text-accent-foreground"
                    : "font-medium text-foreground hover:bg-muted"
                )}
              >
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.9}
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <span>{item.pluralLabel}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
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

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 px-1 text-xs font-bold text-muted-foreground">
          {COMMUNITY_COPY.feed.sidebarContributorsTitle}
        </h2>

        {loadingContributors ? (
          <div className="flex flex-col gap-2.5">
            <div className="h-8 animate-pulse rounded-lg bg-muted/60" />
            <div className="h-8 animate-pulse rounded-lg bg-muted/60" />
            <div className="h-8 animate-pulse rounded-lg bg-muted/60" />
          </div>
        ) : contributors.length === 0 ? (
          <p className="px-1 text-xs text-muted-foreground">
            {COMMUNITY_COPY.feed.contributorsEmpty}
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {contributors.map((person) => {
              const name =
                person.display_name?.trim() ||
                COMMUNITY_COPY.feed.fallbackAuthor;
              return (
                <li
                  key={person.user_id}
                  className="flex items-center justify-between gap-2 px-1"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <UserAvatar
                      src={person.avatar_url}
                      name={name}
                      size="xs"
                    />
                    <span className="truncate text-xs font-semibold text-foreground">
                      {name}
                    </span>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
                    <Award
                      aria-hidden="true"
                      strokeWidth={1.85}
                      className="size-3.5 text-primary"
                    />
                    <span>{toPersianDigits(person.reputation)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
}
