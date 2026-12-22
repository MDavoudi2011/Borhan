"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  OnboardingPlacementResult,
  type ResolvedPlacementTarget,
} from "@/components/onboarding/onboarding-placement-result";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { ProofBlock } from "@/components/ui/proof-block";
import { TacticChip } from "@/components/ui/tactic-chip";
import {
  ONBOARDING_COPY,
  type PlacementQuestion,
} from "@/data/onboarding";
import { toProofLines, toProofStatePreview } from "@/engine/lean-tokenizer";
import { shuffleOptionsDeterministically } from "@/engine/shuffle-options";

export type { ResolvedPlacementTarget };

export interface OnboardingPlacementStepProps {
  question: PlacementQuestion;
  passTarget: ResolvedPlacementTarget;
  fallbackTarget: ResolvedPlacementTarget;
  submitting: boolean;
  errorMessage: string;
  onBack: () => void;
  onFinish: (passed: boolean) => void;
}

export function OnboardingPlacementStep({
  question,
  passTarget,
  fallbackTarget,
  submitting,
  errorMessage,
  onBack,
  onFinish,
}: OnboardingPlacementStepProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const displayedOptions = useMemo(
    () =>
      shuffleOptionsDeterministically(
        question.options,
        `onboarding-placement-${question.levelId}`
      ),
    [question.options, question.levelId]
  );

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
      <OnboardingPlacementResult
        passed={passed}
        feedbackFa={selectedOption.feedbackFa}
        target={target}
        submitting={submitting}
        errorMessage={errorMessage}
        onFinish={() => onFinish(passed)}
      />
    );
  }

  return (
    <div className="animate-step-enter flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
          <BidiText text={question.title} />
        </h1>
        <LazyMathText
          text={question.prompt}
          className="text-xs leading-[1.8] text-muted-foreground sm:text-sm"
        />
      </div>

      <ProofBlock
        title={question.proofTitle}
        lines={proofLines}
        proofState={proofPreview}
      />

      <div dir="ltr" className="flex flex-col gap-2">
        {displayedOptions.map((opt) => (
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
          disabled={!selectedId}
          onClick={() => setChecked(true)}
          className="min-w-0 flex-1"
        >
          {ONBOARDING_COPY.placement.checkCta}
        </Button>
      </div>
    </div>
  );
}
