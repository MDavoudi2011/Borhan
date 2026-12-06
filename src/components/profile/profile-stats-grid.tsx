import { Award, CheckCircle2, Flame, Zap } from "lucide-react";
import { PROFILE_COPY } from "@/data/profile";
import { toPersianDigits } from "@/lib/format";

export interface ProfileStatsGridProps {
  xp: number;
  streak: number;
  completedCount: number;
  totalPlayableCount: number;
  reputation?: number;
}

export function ProfileStatsGrid({
  xp,
  streak,
  completedCount,
  totalPlayableCount,
  reputation = 0,
}: ProfileStatsGridProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
      <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-2.5 py-4 text-center sm:px-3.5">
        <Zap aria-hidden="true" strokeWidth={2} className="size-5 text-primary" />
        <span className="text-lg font-bold text-foreground sm:text-xl">
          {toPersianDigits(xp)}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">
          {PROFILE_COPY.stats.xpLabel}
        </span>
      </div>

      <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-2.5 py-4 text-center sm:px-3.5">
        <Flame aria-hidden="true" strokeWidth={2} className="size-5 text-hint" />
        <span className="text-lg font-bold text-foreground sm:text-xl">
          {toPersianDigits(streak)}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">
          {PROFILE_COPY.stats.streakLabel}
        </span>
      </div>

      <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-2.5 py-4 text-center sm:px-3.5">
        <CheckCircle2
          aria-hidden="true"
          strokeWidth={2}
          className="size-5 text-success"
        />
        <span className="text-lg font-bold text-foreground sm:text-xl">
          {toPersianDigits(completedCount)} از{" "}
          {toPersianDigits(totalPlayableCount)}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">
          {PROFILE_COPY.stats.lessonsLabel}
        </span>
      </div>

      <div className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-2.5 py-4 text-center sm:px-3.5">
        <Award
          aria-hidden="true"
          strokeWidth={2}
          className="size-5 text-primary"
        />
        <span className="text-lg font-bold text-foreground sm:text-xl">
          {toPersianDigits(reputation)}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">
          {PROFILE_COPY.stats.reputationLabel}
        </span>
      </div>
    </div>
  );
}
