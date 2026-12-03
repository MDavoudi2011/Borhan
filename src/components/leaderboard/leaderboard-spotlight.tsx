import Link from "next/link";
import { Flame, Trophy, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { LEADERBOARD_COPY } from "@/data/leaderboard";
import { toPersianDigits } from "@/lib/format";
import type { LeaderboardEntryRow } from "@/lib/supabase/types";

export interface LeaderboardSpotlightProps {
  isAuthenticated: boolean;
  entry: LeaderboardEntryRow | null;
  fallbackName: string | null;
  fallbackAvatar: string | null;
  fallbackXp: number;
  fallbackStreak: number;
}

export function LeaderboardSpotlight({
  isAuthenticated,
  entry,
  fallbackName,
  fallbackAvatar,
  fallbackXp,
  fallbackStreak,
}: LeaderboardSpotlightProps) {
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col gap-3.5 rounded-2xl border border-primary/30 bg-accent/55 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Trophy aria-hidden="true" strokeWidth={1.85} className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-sm font-bold text-foreground sm:text-base">
              {LEADERBOARD_COPY.guestTitle}
            </h2>
            <p className="text-xs leading-[1.7] text-muted-foreground">
              {LEADERBOARD_COPY.guestBannerText}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          render={<Link href="/login" />}
          nativeButton={false}
          className="w-full shrink-0 px-4 sm:w-auto"
        >
          {LEADERBOARD_COPY.guestCta}
        </Button>
      </div>
    );
  }

  const name =
    entry?.display_name?.trim() ||
    fallbackName?.trim() ||
    LEADERBOARD_COPY.fallbackUserName;
  const avatar = entry?.avatar_url ?? fallbackAvatar;
  const xp = entry ? entry.xp : fallbackXp;
  const streak = entry ? entry.streak : fallbackStreak;
  const rank = entry ? Number(entry.rank) : null;

  return (
    <section
      aria-label={LEADERBOARD_COPY.spotlightLabel}
      className="bg-math-dots relative overflow-hidden rounded-2xl border border-primary-border bg-primary p-5 text-primary-foreground shadow-[3px_3px_0_0_var(--primary-border)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <UserAvatar
            src={avatar}
            name={name}
            size="lg"
            variant="inverted"
            className="ring-2 ring-primary-foreground/30"
          />

          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs font-medium opacity-85">
              {LEADERBOARD_COPY.spotlightLabel}
            </span>
            <p className="truncate text-base font-bold sm:text-lg">{name}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end rounded-xl bg-primary-foreground/15 px-3.5 py-2 text-end">
          <span className="text-[11px] font-medium opacity-85">
            {LEADERBOARD_COPY.rankPrefix}
          </span>
          <span className="text-xl leading-tight font-extrabold tabular-nums sm:text-2xl">
            {rank !== null ? toPersianDigits(rank) : "—"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-primary-foreground/20 pt-3 text-xs font-semibold tabular-nums sm:text-sm">
        <span className="inline-flex items-center gap-1.5">
          <Zap aria-hidden="true" strokeWidth={2} className="size-4" />
          <span>
            {toPersianDigits(xp)} {LEADERBOARD_COPY.xpUnit}
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Flame aria-hidden="true" strokeWidth={2} className="size-4" />
          <span>
            {toPersianDigits(streak)} {LEADERBOARD_COPY.streakUnit}
          </span>
        </span>
      </div>
    </section>
  );
}

