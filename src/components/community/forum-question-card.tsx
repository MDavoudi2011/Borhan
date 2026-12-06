"use client";

import Link from "next/link";
import {
  BookOpen,
  Flag,
  Lock,
  Pencil,
  Pin,
  Target,
  ThumbsUp,
  Trash2,
  Unlock,
} from "lucide-react";
import {
  AuthorMeta,
  ClosedBadge,
  ForumTagBadge,
  PinnedBadge,
  PostTypeBadge,
  SolvedBadge,
} from "@/components/community/forum-badges";
import { ForumLeanRunner } from "@/components/community/forum-lean-runner";
import { BidiText } from "@/components/ui/bidi-text";
import { MathText } from "@/components/ui/math-text";
import { COMMUNITY_COPY } from "@/data/community";
import { toPersianDigits } from "@/lib/format";
import type { ForumPostDetailRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface ForumQuestionCardProps {
  post: ForumPostDetailRow;
  viewerId: string | null;
  isAdmin: boolean;
  voting: boolean;
  adminBusy: boolean;
  onVote: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onReport: () => void;
  onTogglePin: () => void;
  onToggleClose: () => void;
  onCompleteInAnswer: (code: string) => void;
}

export function ForumQuestionCard({
  post,
  viewerId,
  isAdmin,
  voting,
  adminBusy,
  onVote,
  onEdit,
  onDelete,
  onReport,
  onTogglePin,
  onToggleClose,
  onCompleteInAnswer,
}: ForumQuestionCardProps) {
  const isAuthor = Boolean(viewerId && viewerId === post.author_id);
  const canModify = isAuthor || isAdmin;
  const isSolved = Boolean(post.accepted_answer_id);

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-1.5">
        {post.is_pinned ? <PinnedBadge /> : null}
        <PostTypeBadge type={post.post_type} />
        {isSolved ? <SolvedBadge /> : null}
        {post.is_closed ? <ClosedBadge /> : null}
      </div>

      <h1 className="text-lg leading-[1.5] font-bold text-foreground sm:text-2xl">
        <BidiText text={post.title} />
      </h1>

      <AuthorMeta
        name={post.author_name}
        avatarUrl={post.author_avatar_url}
        reputation={post.author_reputation}
        role={post.author_role}
        createdAt={post.created_at}
        showReputation
      />

      {post.linked_lesson_slug || post.linked_exercise_slug ? (
        <div className="flex flex-wrap items-center gap-2">
          {post.linked_lesson_slug ? (
            <Link
              href={`/learn/${post.linked_lesson_slug}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-accent-border/70 bg-accent px-3 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
            >
              <BookOpen aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
              <span>{COMMUNITY_COPY.detail.linkedLessonPrefix}:</span>
              <span dir="ltr" className="font-mono text-[11px]">
                {post.linked_lesson_slug}
              </span>
            </Link>
          ) : null}

          {post.linked_exercise_slug ? (
            <Link
              href={`/practice/${post.linked_exercise_slug}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-accent-border/70 bg-accent px-3 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
            >
              <Target aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
              <span>{COMMUNITY_COPY.detail.linkedExercisePrefix}:</span>
              <span dir="ltr" className="font-mono text-[11px]">
                {post.linked_exercise_slug}
              </span>
            </Link>
          ) : null}
        </div>
      ) : null}

      <MathText
        text={post.body}
        className="text-sm leading-[1.9] text-foreground sm:text-[0.9375rem]"
      />

      {post.lean_code ? (
        <ForumLeanRunner
          code={post.lean_code}
          mode="question"
          onCompleteInAnswer={!post.is_closed ? onCompleteInAnswer : undefined}
        />
      ) : null}

      {post.tags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {post.tags.map((slug) => (
            <ForumTagBadge key={slug} slug={slug} />
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
        <button
          type="button"
          disabled={voting || isAuthor}
          title={isAuthor ? COMMUNITY_COPY.detail.ownVoteHint : undefined}
          onClick={onVote}
          aria-pressed={post.viewer_voted}
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
            post.viewer_voted
              ? "border-accent-border bg-accent text-accent-foreground"
              : "border-input bg-background text-foreground hover:bg-muted"
          )}
        >
          <ThumbsUp aria-hidden="true" strokeWidth={1.9} className="size-4" />
          <span>{COMMUNITY_COPY.detail.helpfulButton}</span>
          <span className="rounded-md bg-card/80 px-1.5 py-0.5 text-xs font-bold">
            {toPersianDigits(post.upvotes_count)}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-1">
          {isAdmin ? (
            <>
              <button
                type="button"
                disabled={adminBusy}
                onClick={onTogglePin}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Pin aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                <span>
                  {post.is_pinned
                    ? COMMUNITY_COPY.detail.unpinLabel
                    : COMMUNITY_COPY.detail.pinLabel}
                </span>
              </button>

              <button
                type="button"
                disabled={adminBusy}
                onClick={onToggleClose}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {post.is_closed ? (
                  <Unlock aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                ) : (
                  <Lock aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                )}
                <span>
                  {post.is_closed
                    ? COMMUNITY_COPY.detail.reopenLabel
                    : COMMUNITY_COPY.detail.closeLabel}
                </span>
              </button>
            </>
          ) : null}

          {canModify ? (
            <>
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Pencil aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                <span>{COMMUNITY_COPY.detail.editLabel}</span>
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive-surface/60"
              >
                <Trash2 aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                <span>{COMMUNITY_COPY.detail.deleteLabel}</span>
              </button>
            </>
          ) : null}

          {!isAuthor ? (
            <button
              type="button"
              onClick={onReport}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Flag aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
              <span>{COMMUNITY_COPY.detail.reportLabel}</span>
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

