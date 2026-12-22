"use client";

import { useEffect, useMemo, useRef } from "react";
import { Terminal } from "lucide-react";
import { Callout } from "@/components/ui/callout";
import { CollapsiblePanel } from "@/components/ui/collapsible-panel";
import { LazyMathText } from "@/components/ui/lazy-math-text";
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
  const hasPrimaryContent =
    (step.type === "concept" && Boolean(step.takeaway)) ||
    (step.type !== "concept" && step.type !== "code-write");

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
    <div className="flex flex-col">
      {hasPrimaryContent ? (
        <div className="flex flex-col gap-3.5 sm:gap-5">
          {step.type === "concept" && step.takeaway ? (
            <div className="rounded-xl border border-border border-s-[3px] border-s-primary bg-card px-3 py-2.5 text-[13px] leading-[1.75] text-foreground sm:border-s-4 sm:px-4 sm:py-3 sm:text-sm sm:leading-[1.85]">
              <LazyMathText text={step.takeaway} />
            </div>
          ) : null}

          {step.type === "fill-blank" ? (
            <div className="flex flex-col gap-1.5 rounded-xl border border-border border-s-[3px] border-s-primary bg-surface-code px-3 py-2.5 sm:gap-2 sm:border-s-4 sm:px-4 sm:py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Terminal aria-hidden="true" strokeWidth={1.75} className="size-3.5 text-primary" />
                <span>دستور تاکتیک برای تکمیل</span>
              </div>
              <div
                dir="ltr"
                className="flex min-h-[36px] items-center overflow-x-auto font-mono text-[13px] text-foreground sm:min-h-[40px] sm:text-sm"
              >
                <span className="font-semibold text-code-keyword whitespace-pre">
                  {step.templatePrefix}
                </span>
                <span
                  className={cn(
                    "mx-1 inline-flex min-w-[4.5rem] items-center justify-center rounded-md border px-2 py-0.5 font-mono text-[13px] font-semibold transition-colors duration-150 sm:min-w-[5.5rem] sm:px-2.5 sm:text-sm",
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
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border border-s-[3px] border-s-primary bg-surface-code px-3 py-2.5 sm:gap-3 sm:border-s-4 sm:px-4 sm:py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Terminal aria-hidden="true" strokeWidth={1.75} className="size-4 text-primary" />
                <span>تاکتیک اعمال‌شده</span>
              </div>
              <code
                dir="ltr"
                className="max-w-full overflow-x-auto rounded-md border border-border bg-card px-2 py-1 font-mono text-xs font-semibold text-code-keyword sm:px-2.5 sm:text-sm"
              >
                {step.appliedTactic}
              </code>
            </div>
          ) : null}

          {step.type !== "concept" ? (
            <div className="flex flex-col gap-2 sm:gap-3">
              <span className="text-[11px] font-semibold text-muted-foreground sm:text-xs">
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
                    ? "flex flex-col gap-2 sm:gap-2.5"
                    : "flex flex-wrap items-center gap-2 sm:gap-2.5"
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
        </div>
      ) : null}

      <div ref={hintRef} className="scroll-mb-28">
        <CollapsiblePanel open={showHint}>
          {step.hint ? (
            <div className={cn(hasPrimaryContent && "pt-3.5 sm:pt-5")}>
              <Callout tone="hint" title="راهنما">
                <LazyMathText text={step.hint} />
              </Callout>
            </div>
          ) : null}
        </CollapsiblePanel>
      </div>

      <div ref={feedbackRef} className="scroll-mb-28">
        <CollapsiblePanel open={Boolean(feedback)}>
          {feedback ? (
            <div
              key={`${feedback.tone}-${selectedOptionId ?? "none"}`}
              className={cn(
                "animate-step-enter",
                (hasPrimaryContent || showHint) && "pt-3.5 sm:pt-5"
              )}
            >
              <Callout
                tone={feedback.tone}
                title={feedback.title}
                codeSnippet={feedback.codeSnippet}
              >
                <LazyMathText text={feedback.message} />
              </Callout>
            </div>
          ) : null}
        </CollapsiblePanel>
      </div>
    </div>
  );
}
