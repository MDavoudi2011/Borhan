import { CodeWriteStage } from "@/app/learn/[slug]/_components/code-write-stage";
import { StepInteraction } from "@/app/learn/[slug]/_components/step-interaction";
import { BidiText } from "@/components/ui/bidi-text";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { ProofBlock } from "@/components/ui/proof-block";
import type { CheckResult } from "@/engine/lean-checker";
import { toProofLines, toProofStatePreview } from "@/engine/lean-tokenizer";
import type { StepFeedback, VerificationStatus } from "@/engine/lesson-runner";
import type { LessonStep, ProofState, StepOption } from "@/engine/schema";
import type { HybridLeanCheckResult } from "@/lib/lean/types";

export interface StepStageProps {
  step: LessonStep;
  displayedProofState: ProofState | null;
  selectedOptionId: string | null;
  selectedOption: StepOption | null;
  codeValue: string;
  codeCheckResult: HybridLeanCheckResult | CheckResult | null;
  status: VerificationStatus;
  feedback: StepFeedback | null;
  hintVisible: boolean;
  isChecking?: boolean;
  onSelectOption: (optionId: string) => void;
  onCodeChange: (nextCode: string) => void;
  onResetCode: () => void;
  onCheck: () => void;
}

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
  isChecking = false,
  onSelectOption,
  onCodeChange,
  onResetCode,
  onCheck,
}: StepStageProps) {
  return (
    <div className="animate-step-enter flex flex-col gap-3.5 sm:gap-6">
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <h1 className="text-[17px] leading-[1.45] font-bold text-foreground sm:text-2xl sm:leading-[1.4]">
          <BidiText text={step.title} />
        </h1>
        <LazyMathText
          text={step.prompt}
          className="text-[13.5px] leading-[1.8] text-muted-foreground sm:text-base sm:leading-[1.9]"
        />

        {step.type === "concept" ? (
          <div className="flex flex-col gap-2 pt-0.5 sm:gap-2.5 sm:pt-1">
            {step.body.map((paragraph, index) => (
              <LazyMathText
                key={index}
                text={paragraph}
                className="text-[13.5px] leading-[1.85] text-foreground sm:text-base sm:leading-[1.9]"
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
          isChecking={isChecking}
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
