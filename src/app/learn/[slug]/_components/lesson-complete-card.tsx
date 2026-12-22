import Link from "next/link";
import { CheckCircle2, Clock, Flame, RotateCcw, Target } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { XpAmount } from "@/components/ui/xp-amount";
import type { LessonCompletionSummary } from "@/engine/lesson-runner";
import { toPersianDigits } from "@/lib/format";

export interface NextLessonLink {
  readonly slug: string;
  readonly title: string;
}

export interface LessonCompleteCardProps {
  lessonTitle: string;
  summary: LessonCompletionSummary;
  xpEarned: number;
  isFirstCompletion: boolean;
  streak: number;
  nextLesson: NextLessonLink | null;
  jumpTargetSlug?: string | null;
  jumpUnlockStatus?: "pending" | "success" | "failed";
  syncError?: string;
  onRestart: () => void;
}

export function LessonCompleteCard({
  lessonTitle,
  summary,
  xpEarned,
  isFirstCompletion,
  streak,
  nextLesson,
  jumpTargetSlug = null,
  jumpUnlockStatus = "success",
  syncError = "",
  onRestart,
}: LessonCompleteCardProps) {
  const isJumpUnlock = Boolean(jumpTargetSlug);
  const jumpUnlockFailed = isJumpUnlock && jumpUnlockStatus === "failed";
  const jumpUnlockPending = isJumpUnlock && jumpUnlockStatus === "pending";
  const jumpUnlockSucceeded = isJumpUnlock && jumpUnlockStatus === "success";
  const accuracyPercent =
    summary.interactiveSteps > 0
      ? Math.round(
          (summary.firstTryCorrectCount / summary.interactiveSteps) * 100
        )
      : 100;

  return (
    <div className="animate-step-enter my-auto w-full">
      <Card className="gap-0 border-success-border pt-0 [--card-spacing:--spacing(3.5)] sm:[--card-spacing:--spacing(6)]">
        <div className="flex flex-col items-center gap-2.5 border-b border-success-border bg-success-surface px-4 py-5 text-center sm:gap-3.5 sm:px-8 sm:py-9">
          <div className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-ring-pulse absolute inset-0 rounded-full border-2 border-success"
            />
            <div className="animate-celebrate-pop flex size-12 items-center justify-center rounded-full border-2 border-success-edge bg-success text-success-on-solid sm:size-14">
              <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-6 sm:size-7" />
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <h1 className="text-lg leading-[1.4] font-bold text-foreground sm:text-2xl">
              {jumpUnlockFailed
                ? "بازگشایی میان‌بر ناموفق بود"
                : jumpUnlockPending
                  ? "در حال بازگشایی میان‌بر…"
                  : isJumpUnlock
                    ? "میان‌بر با موفقیت باز شد"
                    : "درس با موفقیت کامل شد"}
            </h1>
            <p className="text-xs font-medium text-success-foreground sm:text-sm">
              {jumpUnlockFailed ? (
                "باز کردن فصل جدید انجام نشد. اتصال خود را بررسی کنید و دوباره تلاش کنید."
              ) : jumpUnlockPending ? (
                "در حال باز کردن فصل جدید برای شما…"
              ) : isJumpUnlock ? (
                "آزمون تایید شد و فصل جدید برای شما باز شد."
              ) : (
                <BidiText text={lessonTitle} />
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs font-semibold text-success-foreground">
            {jumpUnlockFailed ? (
              <span className="rounded-full border border-destructive-border bg-destructive-surface px-3 py-0.5 text-xs font-semibold text-destructive-foreground">
                بازگشایی ناموفق
              </span>
            ) : jumpUnlockPending ? (
              <span className="rounded-full border border-success-border bg-card px-3 py-0.5 text-xs font-semibold text-success-foreground">
                در حال بازگشایی
              </span>
            ) : isJumpUnlock ? (
              <span className="rounded-full border border-success-border bg-card px-3 py-0.5 text-xs font-semibold text-success-foreground">
                بازگشایی فصل جدید
              </span>
            ) : xpEarned > 0 ? (
              <span className="inline-flex items-center gap-1">
                <XpAmount
                  amount={xpEarned}
                  showUnit
                  iconClassName="text-success"
                />
                {!isFirstCompletion ? <span>(مرور)</span> : null}
              </span>
            ) : (
              <span>مرور کامل شد</span>
            )}

            {streak > 0 && !isJumpUnlock ? (
              <span className="inline-flex items-center gap-1.5 text-hint-foreground">
                <Flame aria-hidden="true" strokeWidth={1.75} className="size-3.5 text-hint" />
                <span>{toPersianDigits(streak)} روز پیوسته</span>
              </span>
            ) : null}
          </div>
        </div>

        <CardContent className="py-4 sm:py-6">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <div className="flex flex-col items-center gap-1 rounded-xl border border-success-border bg-success-surface/65 px-2 py-2.5 text-center sm:gap-1.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-success">
                <CheckCircle2 aria-hidden="true" strokeWidth={1.75} className="size-3.5 shrink-0 sm:size-4" />
                <span className="text-[11px] font-medium text-success-foreground sm:text-xs">گام‌ها</span>
              </div>
              <span className="whitespace-nowrap text-[15px] font-bold text-foreground sm:text-xl">
                {toPersianDigits(summary.totalSteps)} از{" "}
                {toPersianDigits(summary.totalSteps)}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 rounded-xl border border-primary/30 bg-accent/70 px-2 py-2.5 text-center sm:gap-1.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-primary">
                <Target aria-hidden="true" strokeWidth={1.75} className="size-3.5 shrink-0 sm:size-4" />
                <span className="text-[11px] font-medium text-accent-foreground sm:text-xs">دقت</span>
              </div>
              <span className="whitespace-nowrap text-[15px] font-bold text-foreground sm:text-xl">
                {toPersianDigits(accuracyPercent)}٪
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 rounded-xl border border-hint-border bg-hint-surface/70 px-2 py-2.5 text-center sm:gap-1.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-hint">
                <Clock aria-hidden="true" strokeWidth={1.75} className="size-3.5 shrink-0 sm:size-4" />
                <span className="text-[11px] font-medium text-hint-foreground sm:text-xs">زمان</span>
              </div>
              <span className="whitespace-nowrap text-[15px] font-bold text-foreground sm:text-xl">
                {toPersianDigits(summary.formattedDuration)}
              </span>
            </div>
          </div>

          {jumpUnlockFailed ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs leading-relaxed text-destructive-foreground"
            >
              بازگشایی فصل جدید انجام نشد. از مسیر یادگیری دوباره تلاش کنید.
            </div>
          ) : null}

          {syncError ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs leading-relaxed text-destructive-foreground"
            >
              {syncError}
            </div>
          ) : null}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 bg-card sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
            {jumpUnlockSucceeded && jumpTargetSlug ? (
              <Button
                variant="success"
                render={<Link href={`/learn/${jumpTargetSlug}`} />}
                nativeButton={false}
                className="flex-1 px-3.5 text-[13px] sm:flex-none sm:px-5 sm:text-sm"
              >
                ورود به فصل جدید
              </Button>
            ) : nextLesson && !isJumpUnlock ? (
              <Button
                variant="success"
                render={<Link href={`/learn/${nextLesson.slug}`} />}
                nativeButton={false}
                className="flex-1 px-3.5 text-[13px] sm:flex-none sm:px-5 sm:text-sm"
              >
                ادامه به درس بعدی
              </Button>
            ) : (
              <Button
                variant="success"
                render={<Link href="/learn" />}
                nativeButton={false}
                className="flex-1 px-3.5 text-[13px] sm:flex-none sm:px-5 sm:text-sm"
              >
                بازگشت به مسیر یادگیری
              </Button>
            )}

            {!isJumpUnlock || jumpUnlockFailed ? (
              <Button
                type="button"
                variant="outline"
                onClick={onRestart}
                className="flex-1 px-3 text-[13px] sm:flex-none sm:px-4 sm:text-sm"
              >
                <RotateCcw strokeWidth={1.75} data-icon="inline-start" />
                <span>مرور درس</span>
              </Button>
            ) : null}
          </div>

          {(isJumpUnlock ? jumpUnlockSucceeded : Boolean(nextLesson)) ? (
            <Button
              variant="ghost"
              render={<Link href="/learn" />}
              nativeButton={false}
              className="w-full px-4 text-muted-foreground sm:w-auto"
            >
              بازگشت به مسیر یادگیری
            </Button>
          ) : null}
        </CardFooter>
      </Card>
    </div>
  );
}
