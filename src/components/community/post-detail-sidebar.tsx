"use client";

import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FolderGit2,
  Heart,
  MessageSquare,
  PenLine,
  Target,
} from "lucide-react";
import {
  AuthorMeta,
  ClosedBadge,
  ForumTagChip,
  PinnedBadge,
  PostTypeBadge,
  SolvedBadge,
} from "@/components/community/forum-badges";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import {
  COMMUNITY_COPY,
  FORUM_POST_TYPE_LABELS,
  getVisiblePostTags,
} from "@/data/community";
import { toPersianDigits } from "@/lib/format";
import type { ForumFeedItemRow, ForumPostDetailRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface PostDetailSidebarProps {
  post: ForumPostDetailRow;
  answersCount: number;
  relatedPosts: readonly ForumFeedItemRow[];
  loadingRelated: boolean;
  onScrollToComposer: () => void;
}

export function PostDetailSidebar({
  post,
  answersCount,
  relatedPosts,
  loadingRelated,
  onScrollToComposer,
}: PostDetailSidebarProps) {
  const isSolved = Boolean(post.accepted_answer_id);
  const visibleTags = getVisiblePostTags(post.tags, post.post_type);

  return (
    <aside
      aria-label="مشخصات گفتگو و گفتگوهای مرتبط"
      className="order-2 flex flex-col gap-4 lg:sticky lg:top-[84px] lg:order-1"
    >
      {/* Card 1: Consolidated post metadata (author, reputation, status, stats, tags, CTA) */}
      <section className="hidden divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card lg:block">
        <div className="p-4">
          <AuthorMeta
            layout="stacked"
            name={post.author_name}
            avatarUrl={post.author_avatar_url}
            reputation={post.author_reputation}
            role={post.author_role}
            createdAt={post.created_at}
            showReputation
          />
        </div>

        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PostTypeBadge type={post.post_type} />

            <div className="flex flex-wrap items-center gap-1.5">
              {post.is_pinned ? <PinnedBadge /> : null}
              {post.is_closed ? <ClosedBadge /> : null}
              {isSolved ? (
                <SolvedBadge />
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                  <Clock
                    aria-hidden="true"
                    strokeWidth={1.9}
                    className="size-3 text-muted-foreground"
                  />
                  <span>{COMMUNITY_COPY.detail.statusWaiting}</span>
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center justify-between rounded-xl bg-secondary/55 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <MessageSquare
                  aria-hidden="true"
                  strokeWidth={1.85}
                  className="size-3.5"
                />
                <span>{COMMUNITY_COPY.feed.answersUnit}</span>
              </span>
              <span className="font-bold text-foreground">
                {toPersianDigits(answersCount)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-secondary/55 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Heart
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5 text-like"
                />
                <span>{COMMUNITY_COPY.feed.likesUnit}</span>
              </span>
              <span className="font-bold text-foreground">
                {toPersianDigits(post.upvotes_count)}
              </span>
            </div>
          </div>

          {!post.is_closed ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onScrollToComposer}
              className="min-h-[40px] w-full text-xs font-semibold"
            >
              <PenLine
                aria-hidden="true"
                strokeWidth={1.9}
                data-icon="inline-start"
              />
              <span>{COMMUNITY_COPY.detail.writeAnswerCta}</span>
            </Button>
          ) : null}
        </div>

        {visibleTags.length > 0 ? (
          <div className="flex flex-col gap-2 p-4">
            <h2 className="text-xs font-bold text-muted-foreground">
              {COMMUNITY_COPY.feed.sidebarTagsTitle}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {visibleTags.map((slug) => (
                <ForumTagChip
                  key={slug}
                  slug={slug}
                  href={`/community?tag=${encodeURIComponent(slug)}`}
                />
              ))}
            </div>
          </div>
        ) : null}

        {post.linked_lesson_slug ||
        post.linked_exercise_slug ||
        post.linked_project_slug ? (
          <div className="flex flex-col gap-2 p-4">
            <h2 className="text-xs font-bold text-muted-foreground">
              {COMMUNITY_COPY.detail.sidebarContextTitle}
            </h2>
            {post.linked_project_slug ? (
              <Link
                href={`/projects/${post.linked_project_slug}`}
                className="flex min-h-[38px] items-center justify-between gap-2 rounded-xl bg-fork-surface px-3 py-1.5 text-xs font-semibold text-fork-foreground transition-colors hover:opacity-90"
              >
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <FolderGit2
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5 shrink-0 text-fork"
                  />
                  <span className="truncate">
                    {post.linked_project_title ?? "پروژهٔ مرتبط"}
                  </span>
                </span>
              </Link>
            ) : null}

            {post.linked_lesson_slug ? (
              <Link
                href={`/learn/${post.linked_lesson_slug}`}
                className="flex min-h-[38px] items-center justify-between gap-2 rounded-xl bg-accent/70 px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent"
              >
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5"
                  />
                  <span>{COMMUNITY_COPY.detail.linkedLessonPrefix}</span>
                </span>
                <span dir="ltr" className="truncate font-mono text-[11px]">
                  {post.linked_lesson_slug}
                </span>
              </Link>
            ) : null}

            {post.linked_exercise_slug ? (
              <Link
                href={`/practice/${post.linked_exercise_slug}`}
                className="flex min-h-[38px] items-center justify-between gap-2 rounded-xl bg-accent/70 px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Target
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5"
                  />
                  <span>{COMMUNITY_COPY.detail.linkedExercisePrefix}</span>
                </span>
                <span dir="ltr" className="truncate font-mono text-[11px]">
                  {post.linked_exercise_slug}
                </span>
              </Link>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Card 2: Related Discussions (visible on both desktop sidebar and mobile bottom) */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="text-xs font-bold text-muted-foreground">
          {COMMUNITY_COPY.detail.sidebarRelatedTitle}
        </h2>

        {loadingRelated ? (
          <div className="flex flex-col gap-2.5">
            <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
          </div>
        ) : relatedPosts.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {COMMUNITY_COPY.detail.sidebarRelatedEmpty}
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {relatedPosts.map((item) => {
              const solved = Boolean(item.accepted_answer_id);
              return (
                <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <Link
                    href={`/community/${item.id}`}
                    className="group flex flex-col gap-1.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="line-clamp-2 text-xs leading-[1.65] font-semibold text-foreground transition-colors group-hover:text-primary">
                      <BidiText text={item.title} />
                    </span>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span>{FORUM_POST_TYPE_LABELS[item.post_type]}</span>
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1",
                            solved && "font-semibold text-success"
                          )}
                        >
                          {solved ? (
                            <CheckCircle2
                              aria-hidden="true"
                              strokeWidth={2}
                              className="size-3"
                            />
                          ) : (
                            <MessageSquare
                              aria-hidden="true"
                              strokeWidth={1.85}
                              className="size-3"
                            />
                          )}
                          <span>{toPersianDigits(item.answers_count)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-like/85">
                          <Heart
                            aria-hidden="true"
                            strokeWidth={2}
                            className="size-3"
                          />
                          <span>{toPersianDigits(item.upvotes_count)}</span>
                        </span>
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </aside>
  );
}
