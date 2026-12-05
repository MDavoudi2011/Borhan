import Link from "next/link";
import { X } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { XpAmount } from "@/components/ui/xp-amount";
import { DIFFICULTY_LABELS, PRACTICE_COPY } from "@/data/practice";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DIFFICULTY_BADGE: Record<PracticeDifficulty, string> = {
  easy: "border border-success-border/75 bg-success-surface text-success-foreground",
  medium: "border border-hint-border/75 bg-hint-surface text-hint-foreground",
  hard: "border border-destructive-border/75 bg-destructive-surface text-destructive-foreground",
  expert: "border border-primary-border bg-primary text-primary-foreground",
};

export interface WorkspaceHeaderProps {
  mode: "daily" | "exercise";
  title: string;
  difficulty: PracticeDifficulty;
  xpReward: number;
}

export function WorkspaceHeader({
  mode,
  title,
  difficulty,
  xpReward,
}: WorkspaceHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 ps-3.5 pe-1 backdrop-blur-sm sm:ps-4 sm:pe-1.5">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
        <h1 className="min-w-0 truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
          <BidiText text={title} />
        </h1>

        <div className="flex shrink-0 items-center gap-1.5">
          {mode === "exercise" ? (
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                DIFFICULTY_BADGE[difficulty]
              )}
            >
              {DIFFICULTY_LABELS[difficulty]}
            </span>
          ) : (
            <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-semibold text-foreground">
              {PRACTICE_COPY.daily.badge}
            </span>
          )}

          <XpAmount
            amount={xpReward}
            showUnit
            unitLabel={PRACTICE_COPY.daily.xpUnit}
            iconClassName="text-accent-foreground"
            className="rounded-md border border-accent-border/80 bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground [&>span:last-child]:hidden sm:[&>span:last-child]:inline"
          />
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        render={<Link href="/practice" />}
        nativeButton={false}
        aria-label={PRACTICE_COPY.workspace.backAriaLabel}
        className="shrink-0"
      >
        <X strokeWidth={1.75} />
      </Button>
    </header>
  );
}
