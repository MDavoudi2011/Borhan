"use client";

import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import {
  ONBOARDING_COPY,
  ONBOARDING_LEVELS,
  type SkillLevelId,
} from "@/data/onboarding";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface OnboardingLevelStepProps {
  selectedLevel: SkillLevelId;
  submitting: boolean;
  errorMessage: string;
  onSelectLevel: (level: SkillLevelId) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function OnboardingLevelStep({
  selectedLevel,
  submitting,
  errorMessage,
  onSelectLevel,
  onBack,
  onContinue,
}: OnboardingLevelStepProps) {
  const isZeroBeginner = selectedLevel === 1;

  return (
    <div className="animate-step-enter flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl leading-[1.4] font-bold tracking-tight text-foreground sm:text-2xl">
          <BidiText text={ONBOARDING_COPY.level.heading} />
        </h1>
        <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {ONBOARDING_COPY.level.subtitle}
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={ONBOARDING_COPY.level.heading}
        className="flex flex-col gap-2.5"
      >
        {ONBOARDING_LEVELS.map((item) => {
          const active = selectedLevel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={submitting}
              onClick={() => onSelectLevel(item.id)}
              className={cn(
                "flex min-h-[64px] w-full items-start gap-3.5 rounded-2xl border px-4 py-3.5 text-start transition-[color,background-color,border-color,transform] duration-150 outline-none active:scale-[0.995] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                active
                  ? "border-primary bg-accent/55 ring-1 ring-primary/35"
                  : "border-border bg-card hover:border-primary/45 hover:bg-muted/35"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-secondary text-muted-foreground"
                )}
              >
                {active ? (
                  <Check aria-hidden="true" strokeWidth={2.5} className="size-4" />
                ) : (
                  toPersianDigits(item.id)
                )}
              </span>

              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-sm font-bold text-foreground">
                  <BidiText text={item.title} />
                </span>
                <p className="text-xs leading-[1.75] text-muted-foreground">
                  <BidiText text={item.description} />
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs leading-relaxed text-destructive-foreground"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          onClick={onBack}
          className="shrink-0 gap-1.5 px-4"
        >
          <ArrowRight aria-hidden="true" strokeWidth={2} className="size-4" />
          <span>{ONBOARDING_COPY.backLabel}</span>
        </Button>

        <Button
          type="button"
          disabled={submitting}
          onClick={onContinue}
          className="min-w-0 flex-1 gap-2"
        >
          {submitting ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              <span>{ONBOARDING_COPY.level.savingLabel}</span>
            </>
          ) : (
            <>
              <span>
                {isZeroBeginner
                  ? ONBOARDING_COPY.level.startFromZeroCta
                  : ONBOARDING_COPY.level.continueToQuizCta}
              </span>
              <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
