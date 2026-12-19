import { Award, Crown, Flame, Zap } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { LEADERBOARD_COPY } from "@/data/leaderboard";
import { toPersianDigits } from "@/lib/format";
import type {
  LeaderboardCategory,
  LeaderboardCategoryEntryRow,
} from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface LeaderboardPodiumProps {
  entries: readonly LeaderboardCategoryEntryRow[];
  category: LeaderboardCategory;
  currentUserId: string | null;
}

function getMetricDisplay(
  entry: LeaderboardCategoryEntryRow,
  category: LeaderboardCategory
): { value: number; Icon: typeof Zap; iconClass: string } {
  if (category === "streak") {
    return {
      value: entry.streak,
      Icon: Flame,
      iconClass: "text-hint",
    };
  }
  if (category === "community") {
    return {
      value: entry.reputation,
      Icon: Award,
      iconClass: "text-primary",
    };
  }
  return {
    value: entry.xp,
    Icon: Zap,
    iconClass: "text-primary",
  };
}

export function LeaderboardPodium({
  entries,
  category,
  currentUserId,
}: LeaderboardPodiumProps) {
  const first = entries[0];
  const second = entries[1];
  const third = entries[2];
  if (!first || !second || !third) return null;

  // Visual order in RTL: #2 (right), #1 (center elevated), #3 (left)
  const slots = [
    {
      entry: second,
      rank: 2,
      avatarClass: "size-12 sm:size-14 ring-2 ring-primary/40 ring-offset-2 ring-offset-card",
      pedestalClass:
        "h-16 sm:h-[76px] border-x border-t border-primary/35 bg-accent/65",
      numeralClass: "text-2xl sm:text-3xl text-primary",
    },
    {
      entry: first,
      rank: 1,
      avatarClass:
        "size-16 sm:size-[72px] ring-[3px] ring-hint-border ring-offset-2 ring-offset-card",
      pedestalClass:
        "h-24 sm:h-[108px] border-x border-t-[3px] border-x-hint-border border-t-hint bg-hint-surface/85",
      numeralClass: "text-3xl sm:text-4xl text-hint",
    },
    {
      entry: third,
      rank: 3,
      avatarClass:
        "size-12 sm:size-14 ring-2 ring-success/45 ring-offset-2 ring-offset-card",
      pedestalClass:
        "h-12 sm:h-[56px] border-x border-t border-success-border bg-success-surface/80",
      numeralClass: "text-xl sm:text-2xl text-success",
    },
  ] as const;

  return (
    <div
      aria-label="سه نفر برتر"
      className="overflow-hidden rounded-2xl border border-border bg-card pt-6 sm:pt-7"
    >
      <div className="grid grid-cols-3 items-end gap-2 px-3 sm:gap-4 sm:px-6">
        {slots.map(({ entry, rank, avatarClass, pedestalClass, numeralClass }) => {
          const isCurrent = Boolean(
            currentUserId && entry.user_id === currentUserId
          );
          const name =
            entry.display_name?.trim() || LEADERBOARD_COPY.fallbackUserName;
          const metric = getMetricDisplay(entry, category);
          const MetricIcon = metric.Icon;

          return (
            <div
              key={entry.user_id}
              className="flex min-w-0 flex-col items-center gap-2 text-center sm:gap-2.5"
            >
              <div className="flex flex-col items-center gap-1.5">
                {rank === 1 ? (
                  <Crown
                    aria-hidden="true"
                    strokeWidth={2.2}
                    className="size-5 text-hint"
                  />
                ) : null}

                <UserAvatar
                  src={entry.avatar_url}
                  name={name}
                  size={rank === 1 ? "lg" : "md"}
                  variant={rank === 1 ? "primary" : "default"}
                  className={avatarClass}
                />
              </div>

              <div className="flex w-full min-w-0 flex-col items-center gap-1 px-1">
                <div className="flex max-w-full min-w-0 items-center justify-center gap-1">
                  <span className="truncate text-xs font-bold text-foreground sm:text-sm">
                    {name}
                  </span>
                  {isCurrent ? (
                    <span className="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] leading-none font-bold text-primary">
                      {LEADERBOARD_COPY.youLabel}
                    </span>
                  ) : null}
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-foreground sm:text-sm">
                  <MetricIcon
                    aria-hidden="true"
                    strokeWidth={2.1}
                    className={cn("size-3.5 shrink-0", metric.iconClass)}
                  />
                  <span>{toPersianDigits(metric.value)}</span>
                </span>
              </div>

              <div
                aria-label={`رتبه ${toPersianDigits(rank)}`}
                className={cn(
                  "mt-1 flex w-full items-center justify-center rounded-t-xl transition-colors",
                  pedestalClass
                )}
              >
                <span className={cn("leading-none font-black", numeralClass)}>
                  {toPersianDigits(rank)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
