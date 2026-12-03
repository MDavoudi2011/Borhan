import { StepInteraction } from "@/app/learn/[slug]/_components/step-interaction";
import { FormattedText } from "@/components/ui/formatted-text";
import { ProofBlock } from "@/components/ui/proof-block";
import { toProofLines, toProofStatePreview } from "@/engine/lean-tokenizer";
import type { StepFeedback, VerificationStatus } from "@/engine/lesson-runner";
import type { LessonStep, ProofState, StepOption } from "@/engine/schema";

export interface StepStageProps {
  step: LessonStep;
  displayedProofState: ProofState;
  selectedOptionId: string | null;
  selectedOption: StepOption | null;
  status: VerificationStatus;
  feedback: StepFeedback | null;
  hintVisible: boolean;
  onSelectOption: (optionId: string) => void;
}

const STEP_TYPE_LABELS: Record<LessonStep["type"], string> = {
  concept: "درسنامهٔ کوتاه",
  "tactic-select": "انتخاب تاکتیک",
  "fill-blank": "تکمیل دستور",
  "goal-predict": "پیش‌بینی هدف بعدی",
};

export function StepStage({
  step,
  displayedProofState,
  selectedOptionId,
  selectedOption,
  status,
  feedback,
  hintVisible,
  onSelectOption,
}: StepStageProps) {
  const proofLines = toProofLines(
    displayedProofState.codeLines,
    displayedProofState.activeLine
  );
  const proofPreview = toProofStatePreview(displayedProofState);

  return (
    <div className="animate-step-enter flex flex-col gap-5 sm:gap-6">
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-primary">
          {STEP_TYPE_LABELS[step.type]}
        </span>
        <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
          {step.title}
        </h1>
        <p className="text-[0.9375rem] leading-[1.85] text-muted-foreground sm:text-base">
          <FormattedText text={step.prompt} />
        </p>

        {step.type === "concept" ? (
          <div className="flex flex-col gap-2 pt-1">
            {step.body.map((paragraph, index) => (
              <p
                key={index}
                className="text-[0.9375rem] leading-[1.85] text-foreground sm:text-base"
              >
                <FormattedText text={paragraph} />
              </p>
            ))}
          </div>
        ) : null}
      </div>

      <ProofBlock
        title={step.proofTitle}
        lines={proofLines}
        proofState={proofPreview}
      />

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
