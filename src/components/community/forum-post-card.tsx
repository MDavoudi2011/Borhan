import Link from "next/link";
import { MessageSquare, ThumbsUp } from "lucide-react";
import {
  AuthorMeta,
  ClosedBadge,
  ForumTagBadge,
  HasLeanBadge,
  PinnedBadge,
  PostTypeBadge,
  SolvedBadge,
  VerifiedProofBadge,
} from "@/components/community/forum-badges";
import { BidiText } from "@/components/ui/bidi-text";
import { MathText } from "@/components/ui/math-text";
import { toPersianDigits } from "@/lib/format";
import type { ForumFeedItemRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

function createMathExcerpt(body: string): string {
  const firstBlocks = body
    .replace(/\$\$[\s\S]+?\$\$/g, " ")
    .replace(/\*\*([^*]+?)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  const maxLen = 220;
  if (firstBlocks.length <= maxLen) return firstBlocks;

  // Truncate safely without splitting inside an inline $...$ or `...` span.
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
  // Guard against odd stray delimiters
  const dollarCount = (slice.match(/\$/g) ?? []).length;
  const tickCount = (slice.match(/`/g) ?? []).length;
  if (dollarCount % 2 !== 0 || tickCount % 2 !== 0) {
    return `${slice.replace(/[$`]/g, "")}…`;
  }
  return `${slice}…`;
}

export interface ForumPostCardProps {
  post: ForumFeedItemRow;
}

export function ForumPostCard({ post }: ForumPostCardProps) {
  const isSolved = Boolean(post.accepted_answer_id);
  const excerpt = createMathExcerpt(post.body);

  return (
    <Link
      href={`/community/${post.id}`}
      prefetch={true}
      className={cn(
        "group block rounded-2xl border bg-card p-4 transition-[border-color,background-color,box-shadow] duration-150 outline-none hover:border-primary/45 hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring sm:p-5",
        post.is_pinned ? "border-hint-border/70" : "border-border"
      )}
    >
      <article className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {post.is_pinned ? <PinnedBadge /> : null}
          <PostTypeBadge type={post.post_type} />
          {isSolved ? <SolvedBadge /> : null}
          {!isSolved && post.has_verified_proof ? (
            <VerifiedProofBadge compact />
          ) : null}
          {post.has_lean_code ? <HasLeanBadge /> : null}
          {post.is_closed ? <ClosedBadge /> : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-[15px] leading-[1.55] font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
            <BidiText text={post.title} />
          </h2>
          {excerpt ? (
            <div className="line-clamp-2 text-xs leading-[1.9] text-muted-foreground sm:text-[13px]">
              <MathText text={excerpt} />
            </div>
          ) : null}
        </div>

        {post.tags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {post.tags.slice(0, 3).map((slug) => (
              <ForumTagBadge key={slug} slug={slug} />
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <AuthorMeta
            name={post.author_name}
            avatarUrl={post.author_avatar_url}
            reputation={post.author_reputation}
            role={post.author_role}
            createdAt={post.created_at}
            compact
          />

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold",
                post.viewer_voted
                  ? "border-accent-border bg-accent text-accent-foreground"
                  : "border-border bg-background text-muted-foreground"
              )}
            >
              <ThumbsUp aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
              <span>{toPersianDigits(post.upvotes_count)}</span>
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold",
                isSolved
                  ? "border-success-border bg-success-surface text-success-foreground"
                  : "border-border bg-background text-muted-foreground"
              )}
            >
              <MessageSquare
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5"
              />
              <span>{toPersianDigits(post.answers_count)}</span>
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

