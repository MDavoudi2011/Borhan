import { MathText } from "@/components/ui/math-text";

export interface ProblemStatementPanelProps {
  statement: string;
}

export function ProblemStatementPanel({
  statement,
}: ProblemStatementPanelProps) {
  return (
    <div className="flex flex-col gap-5 p-5 sm:p-6">
      <MathText
        text={statement}
        className="text-sm text-foreground sm:text-[0.9375rem]"
      />
    </div>
  );
}
