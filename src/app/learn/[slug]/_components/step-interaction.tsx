"use client";

import { useEffect, useMemo, useRef } from "react";
import { Terminal } from "lucide-react";
import { Callout } from "@/components/ui/callout";
import { CollapsiblePanel } from "@/components/ui/collapsible-panel";
import { MathText } from "@/components/ui/math-text";
import { TacticChip } from "@/components/ui/tactic-chip";
import type { StepFeedback, VerificationStatus } from "@/engine/lesson-runner";
import type { LessonStep, StepOption } from "@/engine/schema";
import { shuffleOptionsDeterministically } from "@/engine/shuffle-options";
import { cn } from "@/lib/utils";

export interface StepInteractionProps {
  step: LessonStep;
  selectedOptionId: string | null;
  selectedOption: StepOption | null;
  status: VerificationStatus;
  feedback: StepFeedback | null;
  hintVisible: boolean;
  onSelectOption: (optionId: string) => void;
}

export function StepInteraction({
  step,
  selectedOptionId,
  selectedOption,
  status,
  feedback,
  hintVisible,
  onSelectOption,
}: StepInteractionProps) {
  const hintRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const isVerified = status === "correct";
  const showHint = Boolean(hintVisible && step.hint && !isVerified);

  const displayedOptions = useMemo(() => {
    if (step.type === "concept" || step.type === "code-write") return [];
    return shuffleOptionsDeterministically(step.options, step.id);
  }, [step]);

  useEffect(() => {
    const target = feedback ? feedbackRef.current : showHint ? hintRef.current : null;
    if (!target) return;
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [showHint, feedback]);

  return (
    <div className="flex flex-col gap-5">
      {step.type === "concept" && step.takeaway ? (
        <div className="rounded-xl border border-border border-s-4 border-s-primary bg-card px-4 py-3 text-sm text-foreground">
          <MathText text={step.takeaway} />
        </div>
      ) : null}

      {step.type === "fill-blank" ? (
        <div className="flex flex-col gap-2 rounded-xl border border-border border-s-4 border-s-primary bg-surface-code px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Terminal aria-hidden="true" strokeWidth={1.75} className="size-3.5 text-primary" />
            <span>دستور تاکتیک برای تکمیل</span>
          </div>
          <div
            dir="ltr"
            className="flex min-h-[40px] items-center overflow-x-auto font-mono text-sm text-foreground"
          >
            <span className="font-semibold text-code-keyword whitespace-pre">
              {step.templatePrefix}
            </span>
            <span
              className={cn(
                "mx-1 inline-flex min-w-[5.5rem] items-center justify-center rounded-md border px-2.5 py-0.5 font-mono text-sm font-semibold transition-colors duration-150",
                status === "correct"
                  ? "border-success bg-success-surface text-success-foreground"
                  : status === "incorrect"
                    ? "border-destructive bg-destructive-surface text-destructive-foreground"
                    : "border-dashed border-primary bg-card text-primary"
              )}
            >
              {selectedOption ? selectedOption.label : "___"}
            </span>
            <span className="font-semibold text-code-keyword whitespace-pre">
              {step.templateSuffix}
            </span>
          </div>
        </div>
      ) : null}

      {step.type === "goal-predict" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border border-s-4 border-s-primary bg-surface-code px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Terminal aria-hidden="true" strokeWidth={1.75} className="size-4 text-primary" />
            <span>تاکتیک اعمال‌شده</span>
          </div>
          <code
            dir="ltr"
            className="rounded-md border border-border bg-card px-2.5 py-1 font-mono text-sm font-semibold text-code-keyword"
          >
            {step.appliedTactic}
          </code>
        </div>
      ) : null}

      {step.type !== "concept" && step.type !== "code-write" ? (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold text-muted-foreground">
            {step.type === "goal-predict"
              ? "هدف جدید را انتخاب کنید"
              : step.type === "fill-blank"
                ? "گزینهٔ مناسب برای جای خالی"
                : "تاکتیک درست را انتخاب کنید"}
          </span>

          <div
            dir="ltr"
            className={
              step.type === "goal-predict"
                ? "flex flex-col gap-2.5"
                : "flex flex-wrap items-center gap-2.5"
            }
          >
            {displayedOptions.map((option) => {
              const isSelected = selectedOptionId === option.id;
              return (
                <TacticChip
                  key={option.id}
                  tactic={option.label}
                  selected={isSelected}
                  feedback={isSelected ? status : "idle"}
                  disabled={isVerified && !isSelected}
                  onClick={() => onSelectOption(option.id)}
                  className={
                    step.type === "goal-predict"
                      ? "w-full justify-start text-left"
                      : undefined
                  }
                />
              );
            })}
          </div>
        </div>
      ) : null}

      <div ref={hintRef} className="scroll-mb-28">
        <CollapsiblePanel open={showHint}>
          {step.hint ? (
            <Callout tone="hint" title="راهنما">
              <MathText text={step.hint} />
            </Callout>
          ) : null}
        </CollapsiblePanel>
      </div>

      <div ref={feedbackRef} className="scroll-mb-28">
        <CollapsiblePanel open={Boolean(feedback)}>
          {feedback ? (
            <div
              key={`${feedback.tone}-${selectedOptionId ?? "none"}`}
              className="animate-step-enter"
            >
              <Callout
                tone={feedback.tone}
                title={feedback.title}
                codeSnippet={feedback.codeSnippet}
              >
                <MathText text={feedback.message} />
              </Callout>
            </div>
          ) : null}
        </CollapsiblePanel>
      </div>
    </div>
  );
}
