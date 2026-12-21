import { Lightbulb, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRACTICE_COPY } from "@/data/practice";
import type { VerificationStatus } from "@/engine/lesson-runner";
import { cn } from "@/lib/utils";

export interface LessonActionBarProps {
  hasHint: boolean;
  hintVisible: boolean;
  status: VerificationStatus;
  canCheck: boolean;
  canAdvance: boolean;
  isLastStep: boolean;
  isChecking?: boolean;
  checkLabel?: string;
  finishLabel?: string;
  onToggleHint: () => void;
  onCheck: () => void;
  onAdvance: () => void;
}

export function LessonActionBar({
  hasHint,
  hintVisible,
  status,
  canCheck,
  canAdvance,
  isLastStep,
  isChecking = false,
  checkLabel = "بررسی",
  finishLabel = "پایان درس",
  onToggleHint,
  onCheck,
  onAdvance,
}: LessonActionBarProps) {
  const showHintButton = hasHint && status !== "correct";
  const isVerifiedAdvance = status === "correct" && canAdvance;
  const primaryLabel = canAdvance
    ? isLastStep
      ? finishLabel
      : "ادامه"
    : isChecking
      ? PRACTICE_COPY.workspace.runningLabel
      : checkLabel;

  return (
    <footer className="sticky bottom-0 z-10 border-t border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2.5 px-3.5 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:gap-3 sm:px-6 sm:py-3">
        {showHintButton ? (
          <Button
            type="button"
            variant={hintVisible ? "secondary" : "outline"}
            aria-expanded={hintVisible}
            onClick={onToggleHint}
            className="shrink-0 px-3.5 sm:min-w-[108px] sm:px-5"
          >
            <Lightbulb strokeWidth={1.75} data-icon="inline-start" />
            <span>راهنما</span>
          </Button>
        ) : null}

        <Button
          type="button"
          variant={isVerifiedAdvance ? "success" : "default"}
          disabled={isChecking || (!canAdvance && !canCheck)}
          aria-busy={isChecking}
          onClick={canAdvance ? onAdvance : onCheck}
          className={cn(
            showHintButton
              ? "flex-1 px-4 sm:flex-none sm:px-6"
              : "w-full px-5 sm:ms-auto sm:w-auto sm:px-6"
          )}
        >
          {isChecking && !canAdvance ? (
            <Loader2
              aria-hidden="true"
              strokeWidth={2.2}
              data-icon="inline-start"
              className="animate-spin"
            />
          ) : null}
          {primaryLabel}
        </Button>
      </div>
    </footer>
  );
}
