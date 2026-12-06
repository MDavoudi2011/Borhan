import Link from "next/link";
import { ChevronUp, MessageSquare } from "lucide-react";
import {
  AuthorMeta,
  ClosedBadge,
  ForumTagChip,
  HasLeanBadge,
  PinnedBadge,
  PostTypeBadge,
  SolvedBadge,
  VerifiedProofBadge,
} from "@/components/community/forum-badges";
import { BidiText } from "@/components/ui/bidi-text";
import { MathText } from "@/components/ui/math-text";
import { getVisiblePostTags } from "@/data/community";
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
  onSelectTag?: (slug: ForumTagSlug) => void;
}

export function ForumPostCard({ post, onSelectTag }: ForumPostCardProps) {
  const isSolved = Boolean(post.accepted_answer_id);
  const excerpt = createMathExcerpt(post.body);
  const visibleTags = getVisiblePostTags(post.tags, post.post_type);

  return (
    <article
      className={cn(
        "group relative rounded-2xl border bg-card p-4 transition-[border-color,background-color] duration-150 hover:border-primary/45 sm:p-5",
        post.is_pinned ? "border-hint-border/60" : "border-border"
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <PostTypeBadge type={post.post_type} />
            {isSolved ? <SolvedBadge /> : null}
            {!isSolved && post.has_verified_proof ? (
              <VerifiedProofBadge compact />
            ) : null}
            {post.is_pinned ? <PinnedBadge /> : null}
            {post.has_lean_code ? <HasLeanBadge /> : null}
            {post.is_closed ? <ClosedBadge /> : null}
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

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-0.5">
            <AuthorMeta
              name={post.author_name}
              avatarUrl={post.author_avatar_url}
              reputation={post.author_reputation}
              role={post.author_role}
              createdAt={post.created_at}
              compact
            />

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
          </div>
        </div>

        {/* Dedicated activity counters: compact horizontal row on mobile, calm column on sm+ */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-border/60 pt-2.5 sm:w-[76px] sm:flex-col sm:items-stretch sm:justify-start sm:gap-2 sm:border-t-0 sm:border-s sm:border-border/60 sm:pt-0 sm:ps-4">
          <div
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold",
              post.viewer_voted
                ? "bg-primary/10 text-primary"
                : "bg-secondary/55 text-muted-foreground"
            )}
          >
            <ChevronUp aria-hidden="true" strokeWidth={2.2} className="size-3.5" />
            <span>{toPersianDigits(post.upvotes_count)}</span>
          </div>

          <div
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold",
              isSolved
                ? "bg-success-surface text-success-foreground"
                : "bg-secondary/55 text-muted-foreground"
            )}
          >
            <MessageSquare
              aria-hidden="true"
              strokeWidth={1.9}
              className="size-3.5"
            />
            <span>{toPersianDigits(post.answers_count)}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
