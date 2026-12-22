import Link from "next/link";
import { Award, Crown, Flame, Medal, MessageSquare, Zap } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { LEADERBOARD_COPY } from "@/data/leaderboard";
import { toPersianDigits } from "@/lib/format";
import type {
  LeaderboardCategory,
  LeaderboardCategoryEntryRow,
} from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface LeaderboardRowProps {
  entry: LeaderboardCategoryEntryRow;
  category: LeaderboardCategory;
  isCurrentUser: boolean;
}

function RankMarker({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span
        aria-label="رتبه ۱"
        className="flex size-7 shrink-0 items-center justify-center rounded-full border border-hint-border bg-hint-surface text-hint"
      >
        <Crown aria-hidden="true" strokeWidth={2} className="size-3.5" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span
        aria-label="رتبه ۲"
        className="flex size-7 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-accent text-primary"
      >
        <Medal aria-hidden="true" strokeWidth={2} className="size-3.5" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span
        aria-label="رتبه ۳"
        className="flex size-7 shrink-0 items-center justify-center rounded-full border border-success-border bg-success-surface text-success"
      >
        <Medal aria-hidden="true" strokeWidth={2} className="size-3.5" />
      </span>
    );
  }

  return (
    <span className="flex size-7 shrink-0 items-center justify-center text-sm font-bold text-muted-foreground">
      {toPersianDigits(rank)}
    </span>
  );
}

export function LeaderboardRow({
  entry,
  category,
  isCurrentUser,
}: LeaderboardRowProps) {
  const rank = Number(entry.rank);
  const name = entry.display_name?.trim() || LEADERBOARD_COPY.fallbackUserName;
  const totalContributions = entry.answers_count + entry.posts_count;

  const primaryMetric =
    category === "streak"
      ? {
          value: entry.streak,
          title: `${toPersianDigits(entry.streak)} ${LEADERBOARD_COPY.streakUnit}`,
          Icon: Flame,
          iconClass: "text-hint",
        }
      : category === "community"
        ? {
            value: entry.reputation,
            title: `${toPersianDigits(entry.reputation)} ${LEADERBOARD_COPY.reputationUnit}`,
            Icon: Award,
            iconClass: "text-primary",
          }
        : {
            value: entry.xp,
            title: `${toPersianDigits(entry.xp)} ${LEADERBOARD_COPY.xpUnit}`,
            Icon: Zap,
            iconClass: "text-primary",
          };

  const PrimaryIcon = primaryMetric.Icon;

  return (
    <li className="min-w-0">
      <Link
        href={`/u/${entry.user_id}`}
        className={cn(
          "surface-interactive flex min-w-0 items-center gap-3 rounded-xl border bg-card px-3 py-3 transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring sm:px-4",
          isCurrentUser
            ? "border-primary/45 border-s-[3px] border-s-primary"
            : "border-border"
        )}
      >
      <RankMarker rank={rank} />

      <UserAvatar
        src={entry.avatar_url}
        name={name}
        size="sm"
        variant={isCurrentUser ? "primary" : "default"}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-foreground">
            {name}
          </span>
          {isCurrentUser ? (
            <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">
              {LEADERBOARD_COPY.youLabel}
            </span>
          ) : null}
        </div>

        {category === "xp" && entry.streak > 0 ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Flame aria-hidden="true" strokeWidth={2} className="size-3 text-hint" />
            <span>
              {toPersianDigits(entry.streak)} {LEADERBOARD_COPY.streakUnit}
            </span>
          </span>
        ) : category === "streak" && entry.xp > 0 ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Zap aria-hidden="true" strokeWidth={2} className="size-3 text-primary" />
            <span>
              {toPersianDigits(entry.xp)} {LEADERBOARD_COPY.xpUnit}
            </span>
          </span>
        ) : category === "community" && totalContributions > 0 ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <MessageSquare
              aria-hidden="true"
              strokeWidth={1.9}
              className="size-3 text-muted-foreground"
            />
            <span>
              {toPersianDigits(entry.answers_count)} {LEADERBOARD_COPY.answersUnit}
              {" · "}
              {toPersianDigits(entry.posts_count)} {LEADERBOARD_COPY.postsUnit}
            </span>
          </span>
        ) : null}
      </div>

      <div
        title={primaryMetric.title}
        className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-foreground"
      >
        <PrimaryIcon
          aria-hidden="true"
          strokeWidth={2}
          className={cn("size-4", primaryMetric.iconClass)}
        />
        <span>{toPersianDigits(primaryMetric.value)}</span>
      </div>
      </Link>
    </li>
  );
}
