"use client";

import Link from "next/link";
import { MessageSquare } from "lucide-react";
import {
  AuthorMeta,
  ClosedBadge,
  ForumTagChip,
  HasLeanIcon,
  PinnedBadge,
  PostTypeBadge,
  SolvedBadge,
  VerifiedProofBadge,
} from "@/components/community/forum-badges";
import { LikeButton } from "@/components/community/like-button";
import { BidiText } from "@/components/ui/bidi-text";
import { MathText } from "@/components/ui/math-text";
import { COMMUNITY_COPY, getVisiblePostTags } from "@/data/community";
import { toPersianDigits } from "@/lib/format";
import type { ForumFeedItemRow, ForumTagSlug } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

function createMathExcerpt(body: string): string {
  const firstBlocks = body
    .replace(/\$\$[\s\S]+?\$\$/g, " ")
    .replace(/\*\*([^*]+?)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  const maxLen = 210;
  if (firstBlocks.length <= maxLen) return firstBlocks;

  let inMath = false;
  let inCode = false;
  let safeCut = 0;

  for (let i = 0; i < firstBlocks.length && i < maxLen; i += 1) {
    const ch = firstBlocks[i];
    if (ch === "`" && !inMath) {
      inCode = !inCode;
    } else if (ch === "$" && !inCode) {
      inMath = !inMath;
    } else if (ch === " " && !inMath && !inCode) {
      safeCut = i;
    }
  }

  const cut = safeCut > 60 ? safeCut : maxLen;
  const slice = firstBlocks.slice(0, cut).trimEnd();
  const dollarCount = (slice.match(/\$/g) ?? []).length;
  const tickCount = (slice.match(/`/g) ?? []).length;
  if (dollarCount % 2 !== 0 || tickCount % 2 !== 0) {
    return `${slice.replace(/[$`]/g, "")}…`;
  }
  return `${slice}…`;
}

export interface ForumPostCardProps {
  post: ForumFeedItemRow;
  isAuthor: boolean;
  liking: boolean;
  onToggleLike: () => void;
  onSelectTag?: (slug: ForumTagSlug) => void;
}

export function ForumPostCard({
  post,
  isAuthor,
  liking,
  onToggleLike,
  onSelectTag,
}: ForumPostCardProps) {
  const isSolved = Boolean(post.accepted_answer_id);
  const excerpt = createMathExcerpt(post.body);
  const visibleTags = getVisiblePostTags(post.tags, post.post_type);

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-3 rounded-2xl border bg-card p-4 transition-[border-color,background-color] duration-150 hover:border-primary/45 sm:p-5",
        post.is_pinned ? "border-hint-border/60" : "border-border"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <PostTypeBadge type={post.post_type} />
          {post.is_pinned ? <PinnedBadge /> : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSolved ? <SolvedBadge /> : null}
          {!isSolved && post.has_verified_proof ? (
            <VerifiedProofBadge compact />
          ) : null}
          {post.has_lean_code ? <HasLeanIcon /> : null}
          {post.is_closed ? <ClosedBadge /> : null}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <h2 className="text-base leading-[1.5] font-bold text-foreground sm:text-[17px]">
          <Link
            href={`/community/${post.id}`}
            prefetch={true}
            className="transition-colors outline-none group-hover:text-primary after:absolute after:inset-0 focus-visible:text-primary"
          >
            <BidiText text={post.title} />
          </Link>
        </h2>

        {excerpt ? (
          <MathText
            text={excerpt}
            className="text-xs leading-[1.85] text-muted-foreground sm:text-[13px] [&>p]:line-clamp-2"
          />
        ) : null}
      </div>

      {visibleTags.length > 0 ? (
        <div className="relative z-10 flex flex-wrap items-center gap-1">
          {visibleTags.slice(0, 3).map((slug) => (
            <ForumTagChip
              key={slug}
              slug={slug}
              onClick={
                onSelectTag
                  ? () => onSelectTag(slug as ForumTagSlug)
                  : undefined
              }
            />
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
        <AuthorMeta
          name={post.author_name}
          avatarUrl={post.author_avatar_url}
          reputation={post.author_reputation}
          role={post.author_role}
          createdAt={post.created_at}
          compact
        />

        <div className="relative z-10 flex shrink-0 items-center gap-1.5">
          <LikeButton
            size="sm"
            count={post.upvotes_count}
            liked={post.viewer_voted}
            disabled={liking || isAuthor}
            title={isAuthor ? COMMUNITY_COPY.detail.ownVoteHint : undefined}
            ariaLabel={COMMUNITY_COPY.detail.likeAriaLabel}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleLike();
            }}
          />

          <span
            className={cn(
              "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold",
              isSolved ? "text-success" : "text-muted-foreground"
            )}
          >
            <MessageSquare
              aria-hidden="true"
              strokeWidth={1.9}
              className="size-4"
            />
            <span>{toPersianDigits(post.answers_count)}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
