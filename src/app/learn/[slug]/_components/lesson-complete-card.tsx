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
  onRestart,
}: LessonCompleteCardProps) {
  const isJumpUnlock = Boolean(jumpTargetSlug);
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
              {isJumpUnlock
                ? "میان‌بر با موفقیت باز شد"
                : "درس با موفقیت کامل شد"}
            </h1>
            <p className="text-sm font-medium text-success-foreground">
              {isJumpUnlock ? (
                "آزمون تایید شد و فصل جدید برای شما باز شد."
              ) : (
                <BidiText text={lessonTitle} />
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs font-semibold text-success-foreground">
            {isJumpUnlock ? (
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

        <CardContent className="py-5 sm:py-6">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-success-border bg-success-surface/65 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-success">
                <CheckCircle2 aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
                <span className="text-xs font-medium text-success-foreground">گام‌ها</span>
              </div>
              <span className="text-lg font-bold text-foreground sm:text-xl">
                {toPersianDigits(summary.totalSteps)} از{" "}
                {toPersianDigits(summary.totalSteps)}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-primary/30 bg-accent/70 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-primary">
                <Target aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
                <span className="text-xs font-medium text-accent-foreground">دقت</span>
              </div>
              <span className="text-lg font-bold text-foreground sm:text-xl">
                {toPersianDigits(accuracyPercent)}٪
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-hint-border bg-hint-surface/70 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-hint">
                <Clock aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
                <span className="text-xs font-medium text-hint-foreground">زمان</span>
              </div>
              <span className="text-lg font-bold text-foreground sm:text-xl">
                {toPersianDigits(summary.formattedDuration)}
              </span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 bg-card sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            {jumpTargetSlug ? (
              <Button
                variant="success"
                render={<Link href={`/learn/${jumpTargetSlug}`} />}
                nativeButton={false}
                className="flex-1 px-5 sm:flex-none"
              >
                ورود به فصل جدید
              </Button>
            ) : nextLesson ? (
              <Button
                variant="success"
                render={<Link href={`/learn/${nextLesson.slug}`} />}
                nativeButton={false}
                className="flex-1 px-5 sm:flex-none"
              >
                ادامه به درس بعدی
              </Button>
            ) : (
              <Button
                variant="success"
                render={<Link href="/learn" />}
                nativeButton={false}
                className="flex-1 px-5 sm:flex-none"
              >
                بازگشت به مسیر یادگیری
              </Button>
            )}

            {!isJumpUnlock ? (
              <Button
                type="button"
                variant="outline"
                onClick={onRestart}
                className="flex-1 px-4 sm:flex-none"
              >
                <RotateCcw strokeWidth={1.75} data-icon="inline-start" />
                <span>مرور درس</span>
              </Button>
            ) : null}
          </div>

          {nextLesson || jumpTargetSlug ? (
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
