import { CodeWriteStage } from "@/app/learn/[slug]/_components/code-write-stage";
import { StepInteraction } from "@/app/learn/[slug]/_components/step-interaction";
import { BidiText } from "@/components/ui/bidi-text";
import { MathText } from "@/components/ui/math-text";
import { ProofBlock } from "@/components/ui/proof-block";
import type { CheckResult } from "@/engine/lean-checker";
import { toProofLines, toProofStatePreview } from "@/engine/lean-tokenizer";
import type { StepFeedback, VerificationStatus } from "@/engine/lesson-runner";
import type { LessonStep, ProofState, StepOption } from "@/engine/schema";

export interface StepStageProps {
  step: LessonStep;
  displayedProofState: ProofState | null;
  selectedOptionId: string | null;
  selectedOption: StepOption | null;
  codeValue: string;
  codeCheckResult: CheckResult | null;
  status: VerificationStatus;
  feedback: StepFeedback | null;
  hintVisible: boolean;
  onSelectOption: (optionId: string) => void;
  onCodeChange: (nextCode: string) => void;
  onResetCode: () => void;
  onCheck: () => void;
}

const STEP_TYPE_LABELS: Record<LessonStep["type"], string> = {
  concept: "درسنامهٔ کوتاه",
  "tactic-select": "انتخاب تاکتیک",
  "fill-blank": "تکمیل دستور",
  "goal-predict": "پیش‌بینی هدف بعدی",
  "code-write": "اثبات‌نویسی با کد",
};

export function StepStage({
  step,
  displayedProofState,
  selectedOptionId,
  selectedOption,
  codeValue,
  codeCheckResult,
  status,
  feedback,
  hintVisible,
  onSelectOption,
  onCodeChange,
  onResetCode,
  onCheck,
}: StepStageProps) {
  return (
    <div className="animate-step-enter flex flex-col gap-5 sm:gap-6">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-primary">
          {STEP_TYPE_LABELS[step.type]}
        </span>
        <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
          <BidiText text={step.title} />
        </h1>
        <MathText
          text={step.prompt}
          className="text-[0.9375rem] text-muted-foreground sm:text-base"
        />

        {step.type === "concept" ? (
          <div className="flex flex-col gap-2 pt-1">
            {step.body.map((paragraph, index) => (
              <MathText
                key={index}
                text={paragraph}
                className="text-[0.9375rem] text-foreground sm:text-base"
              />
            ))}
          </div>
        ) : null}
      </div>

      {step.type === "code-write" ? (
        <CodeWriteStage
          starterCode={step.starterCode}
          code={codeValue}
          checkResult={codeCheckResult}
          status={status}
          onCodeChange={onCodeChange}
          onResetCode={onResetCode}
          onCheck={onCheck}
        />
      ) : displayedProofState ? (
        <ProofBlock
          title={step.proofTitle}
          lines={toProofLines(
            displayedProofState.codeLines,
            displayedProofState.activeLine
          )}
          proofState={toProofStatePreview(displayedProofState)}
        />
      ) : null}

      <StepInteraction
        step={step}
        selectedOptionId={selectedOptionId}
        selectedOption={selectedOption}
        status={status}
        feedback={feedback}
        hintVisible={hintVisible}
        onSelectOption={onSelectOption}
      />
    </div>
  );
}
