import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  Code2,
  HelpCircle,
  Lock,
  MessagesSquare,
  Pin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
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

const POST_TYPE_STYLES: Readonly<
  Record<
    ForumPostType,
    { container: string; iconClass: string; Icon: typeof HelpCircle }
  >
> = {
  question: {
    container: "bg-primary/10 text-primary",
    iconClass: "text-primary",
    Icon: HelpCircle,
  },
  theorem: {
    container: "bg-hint-surface text-hint-foreground",
    iconClass: "text-hint",
    Icon: Sparkles,
  },
  discussion: {
    container: "bg-success-surface text-success-foreground",
    iconClass: "text-success",
    Icon: MessagesSquare,
  },
};

export function PostTypeBadge({ type }: { type: ForumPostType }) {
  const cfg = POST_TYPE_STYLES[type];
  const Icon = cfg.Icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
        cfg.container
      )}
    >
      <Icon aria-hidden="true" strokeWidth={2.1} className={cn("size-3.5", cfg.iconClass)} />
      <span>{FORUM_POST_TYPE_LABELS[type]}</span>
    </span>
  );
}

export interface ForumTagChipProps {
  slug: string;
  active?: boolean;
  onClick?: () => void;
  href?: string;
}

export function ForumTagChip({
  slug,
  active = false,
  onClick,
  href,
}: ForumTagChipProps) {
  const label = FORUM_TAG_LABELS[slug] ?? slug;
  const classes = cn(
    "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium transition-colors",
    active
      ? "bg-primary/12 font-semibold text-primary"
      : "text-muted-foreground hover:text-primary"
  );

  const content = (
    <>
      <span aria-hidden="true" className="opacity-55">
        #
      </span>
      <span>{label}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          classes,
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        {content}
      </button>
    );
  }

  return <span className={classes}>{content}</span>;
}

export function VerifiedProofBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-success-surface font-bold text-success-foreground",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
      )}
    >
      <span aria-hidden="true" className="text-success">
        ∎
      </span>
      <span>{COMMUNITY_COPY.feed.verifiedProofShort}</span>
    </span>
  );
}

export function SolvedBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-surface px-2.5 py-0.5 text-[11px] font-bold text-success-foreground">
      <CheckCircle2
        aria-hidden="true"
        strokeWidth={2.1}
        className="size-3.5 text-success"
      />
      <span>{COMMUNITY_COPY.feed.solvedBadge}</span>
    </span>
  );
}

export function PinnedBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-hint">
      <Pin aria-hidden="true" strokeWidth={2.1} className="size-3" />
      <span>{COMMUNITY_COPY.feed.pinnedBadge}</span>
    </span>
  );
}

export function ClosedBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
      <Lock aria-hidden="true" strokeWidth={2} className="size-3" />
      <span>{COMMUNITY_COPY.feed.closedBadge}</span>
    </span>
  );
}

export function HasLeanIcon() {
  return (
    <span
      title="دارای قطعه کد"
      className="inline-flex shrink-0 items-center text-muted-foreground"
    >
      <Code2 aria-hidden="true" strokeWidth={2} className="size-3.5 text-primary" />
      <span className="sr-only">دارای کد</span>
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
  layout?: "inline" | "stacked";
}

export function AuthorMeta({
  name,
  avatarUrl,
  reputation,
  role,
  createdAt,
  showReputation = false,
  compact = false,
  layout = "inline",
}: AuthorMetaProps) {
  const displayName = name?.trim() || COMMUNITY_COPY.feed.fallbackAuthor;
  const relTime = formatRelativePersianTime(createdAt);

  if (layout === "stacked") {
    return (
      <div className="flex min-w-0 items-center gap-3 text-start">
        <UserAvatar src={avatarUrl} name={displayName} size="md" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-bold text-foreground">
              {displayName}
            </span>
            {role === "admin" ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                <ShieldCheck aria-hidden="true" strokeWidth={2} className="size-3" />
                <span>{COMMUNITY_COPY.detail.adminBadge}</span>
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground sm:text-xs">
            {showReputation ? (
              <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                <Award
                  aria-hidden="true"
                  strokeWidth={1.85}
                  className="size-3.5 text-primary"
                />
                <span>
                  {COMMUNITY_COPY.detail.reputationPrefix}{" "}
                  {toPersianDigits(reputation)}
                </span>
              </span>
            ) : null}

            {relTime ? (
              <time
                dateTime={createdAt}
                className="inline-flex items-center gap-1 text-muted-foreground"
              >
                <Clock
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-3.5 text-muted-foreground/75"
                />
                <span>{relTime}</span>
              </time>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-start">
      <div className="flex min-w-0 items-center gap-2">
        <UserAvatar
          src={avatarUrl}
          name={displayName}
          size={compact ? "xs" : "sm"}
        />
        <span className="truncate text-xs font-semibold text-foreground sm:text-[13px]">
          {displayName}
        </span>

        {role === "admin" ? (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
            <ShieldCheck aria-hidden="true" strokeWidth={2} className="size-3" />
            <span>{COMMUNITY_COPY.detail.adminBadge}</span>
          </span>
        ) : null}
      </div>

      {showReputation ? (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
          <Award
            aria-hidden="true"
            strokeWidth={1.85}
            className="size-3.5 text-primary"
          />
          <span>
            {COMMUNITY_COPY.detail.reputationPrefix}{" "}
            {toPersianDigits(reputation)}
          </span>
        </span>
      ) : null}

      {relTime ? (
        <time
          dateTime={createdAt}
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
        >
          <Clock
            aria-hidden="true"
            strokeWidth={1.75}
            className="size-3.5 text-muted-foreground/75"
          />
          <span>{relTime}</span>
        </time>
      ) : null}
    </div>
  );
}
