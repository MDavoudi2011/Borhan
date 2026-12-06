"use client";

import Link from "next/link";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronUp,
  Clock,
  MessageSquare,
  PenLine,
  ShieldCheck,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { COMMUNITY_COPY } from "@/data/community";
import { toPersianDigits } from "@/lib/format";
import type { ForumPostDetailRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface PostDetailSidebarProps {
  post: ForumPostDetailRow;
  answersCount: number;
  onScrollToComposer: () => void;
}

export function PostDetailSidebar({
  post,
  answersCount,
  onScrollToComposer,
}: PostDetailSidebarProps) {
  const isSolved = Boolean(post.accepted_answer_id);
  const authorName =
    post.author_name?.trim() || COMMUNITY_COPY.feed.fallbackAuthor;

  return (
    <aside
      aria-label="جزئیات و وضعیت گفتگو"
      className="hidden lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4"
    >
      <section className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-muted-foreground">
            {COMMUNITY_COPY.detail.sidebarStatusTitle}
          </h2>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
              isSolved
                ? "bg-success-surface text-success-foreground"
                : "bg-secondary text-secondary-foreground"
            )}
          >
            {isSolved ? (
              <CheckCircle2
                aria-hidden="true"
                strokeWidth={2.1}
                className="size-3.5 text-success"
              />
            ) : (
              <Clock
                aria-hidden="true"
                strokeWidth={1.9}
                className="size-3.5 text-muted-foreground"
              />
            )}
            <span>
              {isSolved
                ? COMMUNITY_COPY.feed.solvedBadge
                : COMMUNITY_COPY.detail.statusWaiting}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center justify-between rounded-xl bg-secondary/55 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <MessageSquare aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
              <span>{COMMUNITY_COPY.feed.answersUnit}</span>
            </span>
            <span className="font-bold text-foreground">
              {toPersianDigits(answersCount)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-secondary/55 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <ChevronUp aria-hidden="true" strokeWidth={2.1} className="size-3.5" />
              <span>{COMMUNITY_COPY.feed.upvotesUnit}</span>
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
            onClick={onScrollToComposer}
            className="w-full"
          >
            <PenLine aria-hidden="true" strokeWidth={1.9} data-icon="inline-start" />
            <span>{COMMUNITY_COPY.detail.writeAnswerCta}</span>
          </Button>
        ) : null}
      </section>

      {post.linked_lesson_slug || post.linked_exercise_slug ? (
        <section className="flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-4">
          <h2 className="text-xs font-bold text-muted-foreground">
            {COMMUNITY_COPY.detail.sidebarContextTitle}
          </h2>

          {post.linked_lesson_slug ? (
            <Link
              href={`/learn/${post.linked_lesson_slug}`}
              className="flex min-h-[40px] items-center justify-between gap-2 rounded-xl bg-accent/70 px-3 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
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
              className="flex min-h-[40px] items-center justify-between gap-2 rounded-xl bg-accent/70 px-3 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent"
            >
              <span className="inline-flex items-center gap-1.5">
                <Target aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                <span>{COMMUNITY_COPY.detail.linkedExercisePrefix}</span>
              </span>
              <span dir="ltr" className="truncate font-mono text-[11px]">
                {post.linked_exercise_slug}
              </span>
            </Link>
          ) : null}
        </section>
      ) : null}

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="text-xs font-bold text-muted-foreground">
          {COMMUNITY_COPY.detail.sidebarAuthorTitle}
        </h2>

        <div className="flex items-center gap-3">
          <UserAvatar
            src={post.author_avatar_url}
            name={authorName}
            size="md"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-bold text-foreground">
                {authorName}
              </span>
              {post.author_role === "admin" ? (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                  <ShieldCheck aria-hidden="true" strokeWidth={2} className="size-3" />
                  <span>{COMMUNITY_COPY.detail.adminBadge}</span>
                </span>
              ) : null}
            </div>

            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Award
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 text-primary"
              />
              <span>
                {COMMUNITY_COPY.detail.reputationPrefix}:{" "}
                {toPersianDigits(post.author_reputation)}
              </span>
            </span>
          </div>
        </div>
      </section>
    </aside>
  );
}
