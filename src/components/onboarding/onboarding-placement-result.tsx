"use client";

import { ArrowLeft, CheckCircle2, Compass, Loader2 } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { ONBOARDING_COPY } from "@/data/onboarding";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ResolvedPlacementTarget {
  readonly slug: string | null;
  readonly unitOrder: number;
  readonly unitTitle: string;
  readonly lessonOrder: number;
  readonly lessonTitle: string;
}

export interface OnboardingPlacementResultProps {
  passed: boolean;
  feedbackFa: string;
  target: ResolvedPlacementTarget;
  submitting: boolean;
  errorMessage: string;
  onFinish: () => void;
}

export function OnboardingPlacementResult({
  passed,
  feedbackFa,
  target,
  submitting,
  errorMessage,
  onFinish,
}: OnboardingPlacementResultProps) {
  return (
    <div className="animate-step-enter flex flex-col gap-5">
      <div
        className={cn(
          "flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6",
          passed ? "border-success-border" : "border-hint-border"
        )}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-full border",
              passed
                ? "border-success-border bg-success-surface text-success"
                : "border-hint-border bg-hint-surface text-hint"
            )}
          >
            {passed ? (
              <CheckCircle2 aria-hidden="true" strokeWidth={2.2} className="size-5" />
            ) : (
              <Compass aria-hidden="true" strokeWidth={2} className="size-5" />
            )}
          </span>
          <h1 className="text-lg leading-snug font-bold text-foreground sm:text-xl">
            {passed
              ? ONBOARDING_COPY.placement.passedTitle
              : ONBOARDING_COPY.placement.missedTitle}
          </h1>
        </div>

        <LazyMathText
          text={feedbackFa}
          className="text-xs leading-[1.8] text-muted-foreground sm:text-sm"
        />

        <div className="flex flex-col gap-1 border-t border-border pt-4">
          <span className="text-[11px] font-semibold text-primary">
            نقطهٔ شروع بازشده برای شما
          </span>
          <p className="text-sm font-bold text-foreground">
            فصل {toPersianDigits(target.unitOrder)} — درس{" "}
            {toPersianDigits(target.lessonOrder)}:{" "}
            <BidiText text={target.lessonTitle} />
          </p>
          <p className="pt-0.5 text-xs leading-[1.8] text-muted-foreground">
            {passed
              ? ONBOARDING_COPY.placement.passedNotice
              : ONBOARDING_COPY.placement.missedNotice}
          </p>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs leading-relaxed text-destructive-foreground"
        >
          {errorMessage}
        </div>
      ) : null}

      <Button
        type="button"
        variant={passed ? "success" : "default"}
        disabled={submitting}
        onClick={onFinish}
        className="w-full gap-2"
      >
        {submitting ? (
          <>
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            <span>{ONBOARDING_COPY.placement.savingLabel}</span>
          </>
        ) : (
          <>
            <span>
              {passed
                ? ONBOARDING_COPY.placement.passedCta
                : ONBOARDING_COPY.placement.missedCta}
            </span>
            <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
          </>
        )}
      </Button>
    </div>
  );
}

