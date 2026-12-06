import { Award, CheckCircle2, Code2, Lock, Pin, ShieldCheck } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  COMMUNITY_COPY,
  FORUM_POST_TYPE_LABELS,
  FORUM_TAG_LABELS,
} from "@/data/community";
import { formatRelativePersianTime } from "@/engine/community-schema";
import { toPersianDigits } from "@/lib/format";
import type { ForumPostType, ProfileRole } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export function PostTypeBadge({ type }: { type: ForumPostType }) {
  const isTheorem = type === "theorem";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold",
        isTheorem
          ? "border-accent-border/70 bg-accent text-accent-foreground"
          : "border-border bg-secondary text-secondary-foreground"
      )}
    >
      {FORUM_POST_TYPE_LABELS[type]}
    </span>
  );
}

export function ForumTagBadge({ slug }: { slug: string }) {
  const label = FORUM_TAG_LABELS[slug] ?? slug;
  return (
    <span className="inline-flex items-center rounded-md border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      {label}
    </span>
  );
}

export function VerifiedProofBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-success-border bg-success-surface font-bold text-success-foreground",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      )}
    >
      <span aria-hidden="true" className="text-success">
        ∎
      </span>
      <span>{COMMUNITY_COPY.feed.verifiedProofShort}</span>
    </span>
  );
}

export function AcceptedAnswerBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-success-edge bg-success px-2.5 py-1 text-xs font-bold text-success-on-solid">
      <CheckCircle2 aria-hidden="true" strokeWidth={2.2} className="size-3.5" />
      <span>{COMMUNITY_COPY.detail.acceptedBadge}</span>
    </span>
  );
}

export function SolvedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-success-border bg-success-surface px-2 py-0.5 text-[11px] font-semibold text-success-foreground">
      <CheckCircle2
        aria-hidden="true"
        strokeWidth={2}
        className="size-3 text-success"
      />
      <span>{COMMUNITY_COPY.feed.solvedBadge}</span>
    </span>
  );
}

export function PinnedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-hint-border/70 bg-hint-surface px-2 py-0.5 text-[11px] font-semibold text-hint-foreground">
      <Pin aria-hidden="true" strokeWidth={2} className="size-3 text-hint" />
      <span>{COMMUNITY_COPY.feed.pinnedBadge}</span>
    </span>
  );
}

export function ClosedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
      <Lock aria-hidden="true" strokeWidth={2} className="size-3" />
      <span>{COMMUNITY_COPY.feed.closedBadge}</span>
    </span>
  );
}

export function HasLeanBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-code px-2 py-0.5 text-[11px] font-medium text-foreground">
      <Code2
        aria-hidden="true"
        strokeWidth={1.85}
        className="size-3 text-primary"
      />
      <span>{COMMUNITY_COPY.feed.hasLeanBadge}</span>
    </span>
  );
}

export interface AuthorMetaProps {
  name: string | null;
  avatarUrl: string | null;
  reputation: number;
  role: ProfileRole;
  createdAt: string;
  showReputation?: boolean;
  compact?: boolean;
}

export function AuthorMeta({
  name,
  avatarUrl,
  reputation,
  role,
  createdAt,
  showReputation = false,
  compact = false,
}: AuthorMetaProps) {
  const displayName = name?.trim() || COMMUNITY_COPY.feed.fallbackAuthor;
  const relTime = formatRelativePersianTime(createdAt);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <UserAvatar
        src={avatarUrl}
        name={displayName}
        size={compact ? "xs" : "sm"}
      />
      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="truncate text-xs font-semibold text-foreground sm:text-[13px]">
          {displayName}
        </span>

        {role === "admin" ? (
          <span className="inline-flex items-center gap-0.5 rounded-md border border-accent-border bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
            <ShieldCheck aria-hidden="true" strokeWidth={2} className="size-3" />
            <span>{COMMUNITY_COPY.detail.adminBadge}</span>
          </span>
        ) : null}

        {showReputation ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/70 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            <Award
              aria-hidden="true"
              strokeWidth={1.85}
              className="size-3 text-primary"
            />
            <span>
              {COMMUNITY_COPY.detail.reputationPrefix}{" "}
              {toPersianDigits(reputation)}
            </span>
          </span>
        ) : null}

        {relTime ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span
              aria-hidden="true"
              className="inline-block size-1 shrink-0 rounded-full bg-border"
            />
            <span>{relTime}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

