import { MathText } from "@/components/ui/math-text";

export interface ProblemStatementPanelProps {
  statement: string;
}

export function ProblemStatementPanel({
  statement,
}: ProblemStatementPanelProps) {
  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <MathText
        text={statement}
        className="text-[13.5px] leading-[1.85] text-foreground sm:text-[0.9375rem] sm:leading-[1.9]"
      />
    </div>
  );
}
