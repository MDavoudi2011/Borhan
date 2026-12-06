"use client";

import Link from "next/link";
import { BookOpen, Target } from "lucide-react";
import {
  AuthorMeta,
  ClosedBadge,
  ForumTagChip,
  PinnedBadge,
  PostTypeBadge,
  SolvedBadge,
} from "@/components/community/forum-badges";
import { ForumLeanRunner } from "@/components/community/forum-lean-runner";
import { PostActionsMenu } from "@/components/community/post-actions-menu";
import { UpvoteButton } from "@/components/community/upvote-button";
import { BidiText } from "@/components/ui/bidi-text";
import { MathText } from "@/components/ui/math-text";
import { COMMUNITY_COPY, getVisiblePostTags } from "@/data/community";
import type { ForumPostDetailRow } from "@/lib/supabase/types";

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
  const visibleTags = getVisiblePostTags(post.tags, post.post_type);

  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-2.5">
        <PostTypeBadge type={post.post_type} />
        {isSolved ? <SolvedBadge /> : null}
        {post.is_pinned ? <PinnedBadge /> : null}
        {post.is_closed ? <ClosedBadge /> : null}
      </div>

      <h1 className="text-lg leading-[1.55] font-bold text-foreground sm:text-2xl">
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
        <div className="flex flex-wrap items-center gap-2 lg:hidden">
          {post.linked_lesson_slug ? (
            <Link
              href={`/learn/${post.linked_lesson_slug}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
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
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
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
        className="text-sm leading-[1.95] text-foreground sm:text-[0.9375rem]"
      />

      {post.lean_code ? (
        <ForumLeanRunner
          code={post.lean_code}
          mode="question"
          onCompleteInAnswer={!post.is_closed ? onCompleteInAnswer : undefined}
        />
      ) : null}

      {visibleTags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleTags.map((slug) => (
            <ForumTagChip
              key={slug}
              slug={slug}
              href={`/community?tag=${encodeURIComponent(slug)}`}
            />
          ))}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-4">
        <UpvoteButton
          count={post.upvotes_count}
          voted={post.viewer_voted}
          disabled={voting || isAuthor}
          title={isAuthor ? COMMUNITY_COPY.detail.ownVoteHint : undefined}
          onClick={onVote}
        />

        <PostActionsMenu
          copyUrl={`/community/${post.id}`}
          canModify={canModify}
          isAdmin={isAdmin}
          isPinned={post.is_pinned}
          isClosed={post.is_closed}
          adminBusy={adminBusy}
          showReport={!isAuthor}
          onEdit={onEdit}
          onDelete={onDelete}
          onReport={onReport}
          onTogglePin={onTogglePin}
          onToggleClose={onToggleClose}
        />
      </div>
    </article>
  );
}
