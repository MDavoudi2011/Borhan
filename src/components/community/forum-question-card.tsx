"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Flag, FolderGit2, Share2, Target } from "lucide-react";
import {
  AuthorMeta,
  ClosedBadge,
  ForumTagChip,
  PinnedBadge,
  PostTypeBadge,
  SolvedBadge,
} from "@/components/community/forum-badges";
import { ForumLeanRunner } from "@/components/community/forum-lean-runner";
import { LikeButton } from "@/components/community/like-button";
import { PostActionsMenu } from "@/components/community/post-actions-menu";
import { BidiText } from "@/components/ui/bidi-text";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { COMMUNITY_COPY, getVisiblePostTags } from "@/data/community";
import { shareCommunityUrl } from "@/lib/community";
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
  const [shared, setShared] = useState(false);

  async function handleShare(): Promise<void> {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/community/${post.id}`;
    const outcome = await shareCommunityUrl({ title: post.title, url });
    if (outcome === "shared" || outcome === "copied") {
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    }
  }

  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-7">
      {/* Compact mobile meta (desktop displays full metadata cleanly in the sidebar) */}
      <div className="flex flex-wrap items-start justify-between gap-3 lg:hidden">
        <AuthorMeta
          layout="stacked"
          name={post.author_name}
          avatarUrl={post.author_avatar_url}
          reputation={post.author_reputation}
          role={post.author_role}
          createdAt={post.created_at}
          showReputation
        />

        <div className="flex flex-wrap items-center gap-2">
          {post.is_pinned ? <PinnedBadge /> : null}
          {isSolved ? <SolvedBadge /> : null}
          {post.is_closed ? <ClosedBadge /> : null}
          <PostTypeBadge type={post.post_type} />
        </div>
      </div>

      <h1 className="text-lg leading-[1.55] font-bold text-foreground sm:text-2xl">
        <BidiText text={post.title} />
      </h1>

      {post.linked_lesson_slug ||
      post.linked_exercise_slug ||
      post.linked_project_slug ? (
        <div className="flex flex-wrap items-center gap-2 lg:hidden">
          {post.linked_project_slug ? (
            <Link
              href={`/projects/${post.linked_project_slug}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-fork-surface px-3 text-xs font-semibold text-fork-foreground transition-colors hover:opacity-90"
            >
              <FolderGit2
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 shrink-0 text-fork"
              />
              <span className="max-w-[200px] truncate">
                {post.linked_project_title ?? "پروژهٔ مرتبط"}
              </span>
            </Link>
          ) : null}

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

      <LazyMathText
        text={post.body}
        className="text-sm leading-[1.95] text-foreground sm:text-[0.9375rem]"
      />

      {post.lean_code ? (
        <ForumLeanRunner
          code={post.lean_code}
          onCompleteInAnswer={!post.is_closed ? onCompleteInAnswer : undefined}
        />
      ) : null}

      {visibleTags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 lg:hidden">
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
        <LikeButton
          size="md"
          count={post.upvotes_count}
          liked={post.viewer_voted}
          disabled={voting || isAuthor}
          title={isAuthor ? COMMUNITY_COPY.detail.ownVoteHint : undefined}
          ariaLabel={COMMUNITY_COPY.detail.likeAriaLabel}
          onClick={onVote}
        />

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label={
              shared
                ? COMMUNITY_COPY.detail.shareCopiedLabel
                : COMMUNITY_COPY.detail.shareLabel
            }
            title={
              shared
                ? COMMUNITY_COPY.detail.shareCopiedLabel
                : COMMUNITY_COPY.detail.shareLabel
            }
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {shared ? (
              <Check aria-hidden="true" strokeWidth={2.2} className="size-4 text-success" />
            ) : (
              <Share2 aria-hidden="true" strokeWidth={1.85} className="size-4" />
            )}
          </button>

          {!isAuthor ? (
            <button
              type="button"
              onClick={onReport}
              aria-label={COMMUNITY_COPY.detail.reportActionLabel}
              title={COMMUNITY_COPY.detail.reportActionLabel}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Flag aria-hidden="true" strokeWidth={1.85} className="size-4" />
            </button>
          ) : null}

          <PostActionsMenu
            canModify={canModify}
            isAdmin={isAdmin}
            isPinned={post.is_pinned}
            isClosed={post.is_closed}
            adminBusy={adminBusy}
            onEdit={onEdit}
            onDelete={onDelete}
            onTogglePin={onTogglePin}
            onToggleClose={onToggleClose}
          />
        </div>
      </div>
    </article>
  );
}
