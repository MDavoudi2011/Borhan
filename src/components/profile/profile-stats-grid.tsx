import { Award, CheckCircle2, Flame, Zap } from "lucide-react";
import { PROFILE_COPY } from "@/data/profile";
import { toPersianDigits } from "@/lib/format";

import { cn } from "@/lib/utils";

export interface ProfileStatsGridProps {
  xp: number;
  streak: number;
  completedCount: number;
  totalPlayableCount: number;
  reputation?: number;
  layout?: "2x2" | "row";
}

export function ProfileStatsGrid({
  xp,
  streak,
  completedCount,
  totalPlayableCount,
  reputation = 0,
  layout = "2x2",
}: ProfileStatsGridProps) {
  return (
    <div
      className={cn(
        "grid gap-3",
        layout === "row" ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"
      )}
    >
      <div className="surface-interactive flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-4 text-center sm:px-4">
        <Zap aria-hidden="true" strokeWidth={2} className="size-5 text-primary" />
        <span className="text-lg font-bold text-foreground sm:text-xl">
          {toPersianDigits(xp)}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">
          {PROFILE_COPY.stats.xpLabel}
        </span>
      </div>

      <div className="surface-interactive flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-4 text-center sm:px-4">
        <Flame aria-hidden="true" strokeWidth={2} className="size-5 text-hint" />
        <span className="text-lg font-bold text-foreground sm:text-xl">
          {toPersianDigits(streak)}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground sm:text-xs">
          {PROFILE_COPY.stats.streakLabel}
        </span>
      </div>

      <div className="surface-interactive flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-4 text-center sm:px-4">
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

      <div className="surface-interactive flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-3 py-4 text-center sm:px-4">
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
