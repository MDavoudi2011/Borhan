import Link from "next/link";
import { Award, CheckCircle2, Clock, Code2, Flame } from "lucide-react";
import type { WorkspaceRewardState } from "@/components/practice/proof-status-panel";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { XpAmount } from "@/components/ui/xp-amount";
import { DIFFICULTY_LABELS, PRACTICE_COPY } from "@/data/practice";
import { toPersianDigits } from "@/lib/format";
import type { PracticeDifficulty } from "@/lib/supabase/types";

export interface PracticeCompleteCardProps {
  mode: "daily" | "exercise";
  title: string;
  difficulty: PracticeDifficulty;
  rewardState: WorkspaceRewardState;
  elapsedFormatted: string;
  streak: number;
  onRetryCompletion: () => void;
  onInspectCode: () => void;
}

export function PracticeCompleteCard({
  mode,
  title,
  difficulty,
  rewardState,
  elapsedFormatted,
  streak,
  onRetryCompletion,
  onInspectCode,
}: PracticeCompleteCardProps) {
  const heading =
    mode === "daily"
      ? "چالش روزانه با موفقیت حل شد"
      : "تمرین با موفقیت اثبات شد";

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
              <CheckCircle2
                aria-hidden="true"
                strokeWidth={2}
                className="size-7"
              />
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <h2 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
              {heading}
            </h2>
            <p className="text-sm font-medium text-success-foreground">
              <BidiText text={title} />
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs font-semibold text-success-foreground">
            {rewardState.kind === "awarded" ? (
              <XpAmount
                amount={rewardState.xpAwarded}
                showUnit
                unitLabel={PRACTICE_COPY.daily.xpUnit}
                iconClassName="text-success"
              />
            ) : rewardState.kind === "saving" ? (
              <span>{PRACTICE_COPY.workspace.savingReward}</span>
            ) : rewardState.kind === "review" ? (
              <span>{PRACTICE_COPY.workspace.reviewCompleted}</span>
            ) : rewardState.kind === "failed" ? (
              <span className="text-destructive-foreground">
                {PRACTICE_COPY.workspace.saveFailed}
              </span>
            ) : rewardState.kind === "guest" ? (
              <span>ورود برای ثبت امتیاز</span>
            ) : null}

            {streak > 0 && rewardState.kind !== "guest" ? (
              <span className="inline-flex items-center gap-1.5 text-hint-foreground">
                <Flame
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-3.5 text-hint"
                />
                <span>{toPersianDigits(streak)} روز پیوسته</span>
              </span>
            ) : null}
          </div>
        </div>

        <CardContent className="flex flex-col gap-4 py-5 sm:py-6">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-success-border bg-success-surface/65 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-success">
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-4 shrink-0"
                />
                <span className="text-xs font-medium text-success-foreground">
                  وضعیت
                </span>
              </div>
              <span className="text-base font-bold text-foreground sm:text-lg">
                تأیید قطعی
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-primary/30 bg-accent/70 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-primary">
                <Award
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-4 shrink-0"
                />
                <span className="text-xs font-medium text-accent-foreground">
                  سطح
                </span>
              </div>
              <span className="text-base font-bold text-foreground sm:text-lg">
                {DIFFICULTY_LABELS[difficulty]}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-hint-border bg-hint-surface/70 px-2.5 py-3.5 text-center sm:p-4">
              <div className="flex items-center gap-1.5 text-hint">
                <Clock
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-4 shrink-0"
                />
                <span className="text-xs font-medium text-hint-foreground">
                  زمان
                </span>
              </div>
              <span className="text-base font-bold text-foreground sm:text-lg">
                {toPersianDigits(elapsedFormatted)}
              </span>
            </div>
          </div>

          {rewardState.kind === "failed" ? (
            <div
              role="alert"
              className="flex flex-col gap-2.5 rounded-xl border border-destructive-border bg-destructive-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="min-w-0 flex-1 text-xs leading-[1.8] text-destructive-foreground">
                {PRACTICE_COPY.workspace.saveError}
              </p>
              <Button
                type="button"
                size="sm"
                onClick={onRetryCompletion}
                className="shrink-0"
              >
                {PRACTICE_COPY.workspace.retrySave}
              </Button>
            </div>
          ) : null}

          {rewardState.kind === "guest" ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-secondary/45 px-4 py-3">
              <p className="min-w-0 flex-1 text-xs leading-[1.8] text-muted-foreground">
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
        </CardContent>

        <CardFooter className="flex flex-col gap-2.5 bg-card sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="success"
            render={<Link href="/practice" />}
            nativeButton={false}
            className="w-full px-6 sm:w-auto"
          >
            {PRACTICE_COPY.workspace.backToPractice}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onInspectCode}
            className="w-full gap-2 px-4 sm:w-auto"
          >
            <Code2 strokeWidth={1.75} className="size-4" />
            <span>مشاهدهٔ کد اثبات</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
