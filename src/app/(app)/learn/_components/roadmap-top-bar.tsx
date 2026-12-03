"use client";

import { CheckCircle2, Flame, Zap } from "lucide-react";
import { toPersianDigits } from "@/lib/format";

export interface RoadmapTopBarProps {
  completedCount: number;
  totalPlayableCount: number;
  streak: number;
  xp: number;
}

export function RoadmapTopBar({
  completedCount,
  totalPlayableCount,
  streak,
  xp,
}: RoadmapTopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
      <div
        aria-label="خلاصهٔ پیشرفت"
        className="mx-auto grid w-full max-w-2xl grid-cols-3 items-center px-4 py-1.5 sm:px-6"
      >
        <div
          title="درس‌های تکمیل‌شده"
          className="flex min-h-[44px] items-center justify-center gap-1.5 text-sm tabular-nums"
        >
          <CheckCircle2
            aria-hidden="true"
            strokeWidth={2}
            className="size-[18px] shrink-0 text-success"
          />
          <span className="font-bold text-foreground">
            {toPersianDigits(`${completedCount}/${totalPlayableCount}`)}
          </span>
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            درس
          </span>
        </div>

        <div
          title="روزهای پیوسته"
          className="flex min-h-[44px] items-center justify-center gap-1.5 text-sm tabular-nums"
        >
          <Flame
            aria-hidden="true"
            strokeWidth={2}
            className="size-[18px] shrink-0 text-hint"
          />
          <span className="font-bold text-foreground">
            {toPersianDigits(streak)}
          </span>
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            روز پیوسته
          </span>
        </div>

        <div
          title="امتیاز تجربه"
          className="flex min-h-[44px] items-center justify-center gap-1.5 text-sm tabular-nums"
        >
          <Zap
            aria-hidden="true"
            strokeWidth={2}
            className="size-[18px] shrink-0 text-primary"
          />
          <span className="font-bold text-foreground">
            {toPersianDigits(xp)}
          </span>
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            امتیاز
          </span>
        </div>
      </div>
    </header>
  );
}
