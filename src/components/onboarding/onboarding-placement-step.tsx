"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, Compass, Loader2 } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/ui/math-text";
import { ProofBlock } from "@/components/ui/proof-block";
import { TacticChip } from "@/components/ui/tactic-chip";
import {
  ONBOARDING_COPY,
  type PlacementQuestion,
} from "@/data/onboarding";
import { toProofLines, toProofStatePreview } from "@/engine/lean-tokenizer";
import { toPersianDigits } from "@/lib/format";

export interface ResolvedPlacementTarget {
  readonly slug: string | null;
  readonly unitOrder: number;
  readonly unitTitle: string;
  readonly lessonOrder: number;
  readonly lessonTitle: string;
}

export interface OnboardingPlacementStepProps {
  question: PlacementQuestion;
  passTarget: ResolvedPlacementTarget;
  fallbackTarget: ResolvedPlacementTarget;
  submitting: boolean;
  errorMessage: string;
  onFinish: (passed: boolean) => void;
}

export function OnboardingPlacementStep({
  question,
  passTarget,
  fallbackTarget,
  submitting,
  errorMessage,
  onFinish,
}: OnboardingPlacementStepProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const selectedOption =
    question.options.find((opt) => opt.id === selectedId) ?? null;
  const passed = checked && selectedId === question.correctOptionId;
  const target = passed ? passTarget : fallbackTarget;

  const proofLines = toProofLines(
    question.proofState.codeLines,
    question.proofState.activeLine
  );
  const proofPreview = toProofStatePreview(question.proofState);

  if (checked && selectedOption) {
    return (
      <div className="animate-step-enter flex flex-col gap-5">
        <div
          className={
            passed
              ? "flex flex-col gap-3.5 rounded-2xl border border-success-border bg-success-surface p-5 sm:p-6"
              : "flex flex-col gap-3.5 rounded-2xl border border-hint-border bg-hint-surface p-5 sm:p-6"
          }
        >
          <div className="flex items-center gap-2.5">
            {passed ? (
              <CheckCircle2
                aria-hidden="true"
                strokeWidth={2.2}
                className="size-6 shrink-0 text-success"
              />
            ) : (
              <Compass
                aria-hidden="true"
                strokeWidth={2}
                className="size-6 shrink-0 text-hint"
              />
            )}
            <h1
              className={
                passed
                  ? "text-lg font-bold text-success-foreground sm:text-xl"
                  : "text-lg font-bold text-hint-foreground sm:text-xl"
              }
            >
              {passed
                ? ONBOARDING_COPY.placement.passedTitle
                : ONBOARDING_COPY.placement.missedTitle}
            </h1>
          </div>

          <MathText
            text={selectedOption.feedbackFa}
            className={
              passed
                ? "text-xs text-success-foreground/95 sm:text-sm"
                : "text-xs text-hint-foreground/95 sm:text-sm"
            }
          />

          <div className="rounded-xl border border-border bg-card px-4 py-3.5">
            <span className="text-[11px] font-semibold text-primary">
              نقطهٔ شروع بازشده برای شما
            </span>
            <p className="mt-1 text-sm font-bold text-foreground">
              فصل {toPersianDigits(target.unitOrder)} — درس{" "}
              {toPersianDigits(target.lessonOrder)}:{" "}
              <BidiText text={target.lessonTitle} />
            </p>
            <p className="mt-1.5 text-xs leading-[1.8] text-muted-foreground">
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
          onClick={() => onFinish(passed)}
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

  return (
    <div className="animate-step-enter flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-primary">
          {ONBOARDING_COPY.placement.badge}
        </span>
        <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
          <BidiText text={question.title} />
        </h1>
        <MathText
          text={question.prompt}
          className="text-xs text-muted-foreground sm:text-sm"
        />
      </div>

      <ProofBlock
        title={question.proofTitle}
        lines={proofLines}
        proofState={proofPreview}
      />

      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-semibold text-muted-foreground">
          {ONBOARDING_COPY.placement.chooseOptionLabel}
        </span>
        <div dir="ltr" className="flex flex-col gap-2">
          {question.options.map((opt) => (
            <TacticChip
              key={opt.id}
              tactic={opt.label}
              selected={selectedId === opt.id}
              feedback="idle"
              onClick={() => setSelectedId(opt.id)}
              className="w-full justify-start text-left"
            />
          ))}
        </div>
      </div>

      <Button
        type="button"
        disabled={!selectedId}
        onClick={() => setChecked(true)}
        className="w-full"
      >
        {ONBOARDING_COPY.placement.checkCta}
      </Button>
    </div>
  );
}

