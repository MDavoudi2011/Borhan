import { Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { VerificationStatus } from "@/engine/lesson-runner";

export interface LessonActionBarProps {
  hasHint: boolean;
  hintVisible: boolean;
  status: VerificationStatus;
  canCheck: boolean;
  canAdvance: boolean;
  isLastStep: boolean;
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
    : checkLabel;

  return (
    <footer className="sticky bottom-0 z-10 border-t border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div>
          {showHintButton ? (
            <Button
              type="button"
              variant={hintVisible ? "secondary" : "outline"}
              aria-expanded={hintVisible}
              onClick={onToggleHint}
              className="min-w-[108px] px-5"
            >
              <Lightbulb strokeWidth={1.75} data-icon="inline-start" />
              <span>راهنما</span>
            </Button>
          ) : null}
        </div>

        <Button
          type="button"
          variant={isVerifiedAdvance ? "success" : "default"}
          disabled={!canAdvance && !canCheck}
          onClick={canAdvance ? onAdvance : onCheck}
          className="px-6"
        >
          {primaryLabel}
        </Button>
      </div>
    </footer>
  );
}
