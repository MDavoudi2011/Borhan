import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  Target,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { PRACTICE_COPY } from "@/data/practice";
import type { LessonCompletionSummary } from "@/engine/lesson-runner";
import { toPersianDigits } from "@/lib/format";

export type PracticeCompletionStatus =
  | { readonly kind: "saving" }
  | { readonly kind: "awarded"; readonly xpAwarded: number }
  | { readonly kind: "review" }
  | { readonly kind: "guest"; readonly potentialXp: number };

export interface PracticeCompleteCardProps {
  mode: "daily" | "exercise";
  title: string;
  summary: LessonCompletionSummary;
  rewardStatus: PracticeCompletionStatus;
  onRestart: () => void;
}

export function PracticeCompleteCard({
  mode,
  title,
  summary,
  rewardStatus,
  onRestart,
}: PracticeCompleteCardProps) {
  const accuracyPercent =
    summary.interactiveSteps > 0
      ? Math.round(
          (summary.firstTryCorrectCount / summary.interactiveSteps) * 100
        )
      : 100;

  return (
    <div className="animate-step-enter my-auto w-full">
      <Card className="gap-0 border-success-border pt-0">
        <div className="flex flex-col items-center gap-3.5 border-b border-success-border bg-success-surface px-5 py-7 text-center sm:px-8 sm:py-9">
          <div className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-ring-pulse absolute inset-0 rounded-full border-2 border-success"
            />
            <div className="animate-celebrate-pop flex size-14 items-center justify-center rounded-full border-2 border-success-edge bg-success text-success-on-solid">
              <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-7" />
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
              {mode === "daily"
                ? PRACTICE_COPY.player.dailyCompletedTitle
                : PRACTICE_COPY.player.exerciseCompletedTitle}
            </h1>
            <p className="text-sm font-medium text-success-foreground">{title}</p>
          </div>

          <div className="pt-1 text-xs font-semibold text-success-foreground tabular-nums">
            {rewardStatus.kind === "saving" ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                <span>{PRACTICE_COPY.player.savingReward}</span>
              </span>
            ) : rewardStatus.kind === "awarded" ? (
              <span className="inline-flex items-center gap-1.5">
                <Zap aria-hidden="true" strokeWidth={2} className="size-4 text-success" />
                <span>
                  +{toPersianDigits(rewardStatus.xpAwarded)}{" "}
                  {PRACTICE_COPY.daily.xpUnit}
                </span>
              </span>
            ) : rewardStatus.kind === "review" ? (
              <span>{PRACTICE_COPY.player.reviewCompletedBadge}</span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Zap aria-hidden="true" strokeWidth={2} className="size-4 text-success" />
                <span>
                  +{toPersianDigits(rewardStatus.potentialXp)}{" "}
                  {PRACTICE_COPY.daily.xpUnit}
                </span>
              </span>
            )}
          </div>
        </div>

        <CardContent className="flex flex-col gap-4 py-5 sm:py-6">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-success-border bg-success-surface/65 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-success">
                <CheckCircle2 aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
                <span className="text-xs font-medium text-success-foreground">گام‌ها</span>
              </div>
              <span className="text-lg font-bold text-foreground tabular-nums sm:text-xl">
                {toPersianDigits(summary.totalSteps)} از{" "}
                {toPersianDigits(summary.totalSteps)}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-primary/30 bg-accent/70 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-primary">
                <Target aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
                <span className="text-xs font-medium text-accent-foreground">دقت</span>
              </div>
              <span className="text-lg font-bold text-foreground tabular-nums sm:text-xl">
                {toPersianDigits(accuracyPercent)}٪
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-hint-border bg-hint-surface/70 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-hint">
                <Clock aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
                <span className="text-xs font-medium text-hint-foreground">زمان</span>
              </div>
              <span className="text-lg font-bold text-foreground tabular-nums sm:text-xl">
                {toPersianDigits(summary.formattedDuration)}
              </span>
            </div>
          </div>

          {rewardStatus.kind === "guest" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/45 px-4 py-3">
              <p className="min-w-0 flex-1 text-xs leading-[1.8] text-muted-foreground">
                {PRACTICE_COPY.player.guestHint}
              </p>
              <Button
                size="sm"
                render={<Link href="/login" />}
                nativeButton={false}
                className="shrink-0 px-4"
              >
                {PRACTICE_COPY.player.guestCta}
              </Button>
            </div>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-2.5 bg-card">
          <Button
            variant="success"
            render={<Link href="/practice" />}
            nativeButton={false}
            className="flex-1 px-5 sm:flex-none"
          >
            {PRACTICE_COPY.player.backToPractice}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onRestart}
            className="flex-1 px-4 sm:flex-none"
          >
            <RotateCcw strokeWidth={1.75} data-icon="inline-start" />
            <span>{PRACTICE_COPY.player.restartLabel}</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
