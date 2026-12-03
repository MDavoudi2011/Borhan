import { Crown, Flame, Medal, Zap } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { LEADERBOARD_COPY } from "@/data/leaderboard";
import { toPersianDigits } from "@/lib/format";
import type { LeaderboardEntryRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface LeaderboardRowProps {
  entry: LeaderboardEntryRow;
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
    <span className="flex size-7 shrink-0 items-center justify-center text-sm font-bold text-muted-foreground tabular-nums">
      {toPersianDigits(rank)}
    </span>
  );
}

export function LeaderboardRow({ entry, isCurrentUser }: LeaderboardRowProps) {
  const rank = Number(entry.rank);
  const name = entry.display_name?.trim() || LEADERBOARD_COPY.fallbackUserName;

  return (
    <li
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-xl border px-3 py-3 transition-colors sm:px-4",
        isCurrentUser
          ? "border-primary/45 bg-accent/45"
          : "border-border bg-card"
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

        {entry.streak > 0 ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
            <Flame aria-hidden="true" strokeWidth={2} className="size-3 text-hint" />
            <span>
              {toPersianDigits(entry.streak)} {LEADERBOARD_COPY.streakUnit}
            </span>
          </span>
        ) : null}
      </div>

      <div
        title={`${toPersianDigits(entry.xp)} ${LEADERBOARD_COPY.xpUnit}`}
        className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-foreground tabular-nums"
      >
        <Zap aria-hidden="true" strokeWidth={2} className="size-4 text-primary" />
        <span>{toPersianDigits(entry.xp)}</span>
      </div>
    </li>
  );
}
