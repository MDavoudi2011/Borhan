import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { WorkspaceRewardState } from "@/components/practice/proof-status-panel";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/ui/math-text";
import { XpAmount } from "@/components/ui/xp-amount";
import { DIFFICULTY_LABELS, PRACTICE_COPY } from "@/data/practice";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DIFFICULTY_BADGE: Record<PracticeDifficulty, string> = {
  easy: "bg-success-surface text-success-foreground",
  medium: "bg-hint-surface text-hint-foreground",
  hard: "bg-destructive-surface text-destructive-foreground",
};

export interface ProblemStatementPanelProps {
  mode: "daily" | "exercise";
  title: string;
  statement: string;
  difficulty: PracticeDifficulty;
  xpReward: number;
  accomplished: boolean;
  rewardState: WorkspaceRewardState;
}

export function ProblemStatementPanel({
  mode,
  title,
  statement,
  difficulty,
  xpReward,
  accomplished,
  rewardState,
}: ProblemStatementPanelProps) {
  return (
    <div className="flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {mode === "exercise" ? (
            <span
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-semibold",
                DIFFICULTY_BADGE[difficulty]
              )}
            >
              {DIFFICULTY_LABELS[difficulty]}
            </span>
          ) : (
            <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
              {PRACTICE_COPY.daily.badge}
            </span>
          )}

          <XpAmount
            amount={xpReward}
            showUnit
            unitLabel={PRACTICE_COPY.daily.xpUnit}
            iconClassName="text-primary"
            className="rounded-md bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground"
          />
        </div>

        <h1 className="text-xl leading-[1.4] font-bold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
      </div>

      <section
        aria-labelledby="problem-statement-heading"
        className="flex flex-col gap-2.5 border-t border-border pt-4"
      >
        <h2
          id="problem-statement-heading"
          className="text-xs font-bold text-muted-foreground"
        >
          {PRACTICE_COPY.workspace.statementHeading}
        </h2>
        <MathText
          text={statement}
          className="text-sm text-foreground sm:text-[0.9375rem]"
        />
      </section>

      {accomplished ? (
        <div className="animate-step-enter flex flex-col gap-3.5 rounded-2xl border border-success-border bg-success-surface p-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              aria-hidden="true"
              strokeWidth={2.25}
              className="size-5 shrink-0 text-success"
            />
            <span className="text-sm font-bold text-success-foreground">
              {PRACTICE_COPY.workspace.verifiedTitle}
            </span>
          </div>

          {rewardState.kind === "guest" ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-success-border/60 pt-3">
              <p className="min-w-0 flex-1 text-xs leading-[1.8] text-success-foreground/90">
                {PRACTICE_COPY.workspace.guestHint}
              </p>
              <Button
                size="sm"
                render={<Link href="/login" />}
                nativeButton={false}
                className="shrink-0"
              >
                {PRACTICE_COPY.workspace.guestCta}
              </Button>
            </div>
          ) : null}

          <Button
            variant="outline"
            size="sm"
            render={<Link href="/practice" />}
            nativeButton={false}
            className="w-full border-success-border bg-card text-foreground hover:bg-background"
          >
            {PRACTICE_COPY.workspace.backToPractice}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
