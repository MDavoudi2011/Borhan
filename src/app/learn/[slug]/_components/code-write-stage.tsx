"use client";

import { useMemo } from "react";
import { AlertCircle, CheckCircle2, Terminal } from "lucide-react";
import { LeanCodeEditor } from "@/components/practice/lean-code-editor";
import { PRACTICE_COPY } from "@/data/practice";
import type { CheckResult } from "@/engine/lean-checker";
import {
  getCodeWriteInitialPreview,
  type VerificationStatus,
} from "@/engine/lesson-runner";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

interface GroupedHypothesis {
  readonly names: string;
  readonly type: string;
}

function groupHypotheses(
  hypotheses: readonly { readonly name: string; readonly type: string }[]
): GroupedHypothesis[] {
  const grouped: { names: string[]; type: string }[] = [];
  for (const hyp of hypotheses) {
    const prev = grouped[grouped.length - 1];
    if (prev && prev.type === hyp.type) {
      prev.names.push(hyp.name);
    } else {
      grouped.push({ names: [hyp.name], type: hyp.type });
    }
  }
  return grouped.map((g) => ({ names: g.names.join(" "), type: g.type }));
}

export interface CodeWriteStageProps {
  starterCode: string;
  code: string;
  checkResult: CheckResult | null;
  status: VerificationStatus;
  onCodeChange: (next: string) => void;
  onResetCode: () => void;
  onCheck: () => void;
}

export function CodeWriteStage({
  starterCode,
  code,
  checkResult,
  status,
  onCodeChange,
  onResetCode,
  onCheck,
}: CodeWriteStageProps) {
  const initialPreview = useMemo(
    () => getCodeWriteInitialPreview(starterCode),
    [starterCode]
  );

  const displayResult = checkResult ?? initialPreview;
  const isAccomplished = status === "correct";
  const hasError = Boolean(checkResult?.error);
  const isIncomplete =
    status === "incorrect" && !hasError && displayResult.goals.length > 0;

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors duration-200",
        isAccomplished
          ? "border-success-border"
          : status === "incorrect"
            ? "border-destructive-border"
            : "border-border"
      )}
    >
      <div className="flex h-[188px] flex-col sm:h-[212px]">
        <LeanCodeEditor
          value={code}
          onChange={onCodeChange}
          onRun={onCheck}
          onReset={onResetCode}
          errorLine={checkResult?.error?.line}
          compactRunButton
        />
      </div>

      <section
        aria-label={PRACTICE_COPY.workspace.statusHeading}
        className="flex flex-col border-t border-border bg-card"
      >
        <div className="flex h-9 items-center justify-between gap-2 border-b border-border px-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Terminal
              aria-hidden="true"
              strokeWidth={1.85}
              className="size-3.5 text-primary"
            />
            <span>{PRACTICE_COPY.workspace.statusHeading}</span>
          </span>

          {isAccomplished ? (
            <span
              dir="ltr"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-success"
            >
              <CheckCircle2 aria-hidden="true" strokeWidth={2.2} className="size-3.5" />
              <span>{PRACTICE_COPY.workspace.verifiedSub}</span>
            </span>
          ) : displayResult.goals.length > 0 ? (
            <span className="font-sans text-[11px] font-medium text-muted-foreground">
              {PRACTICE_COPY.workspace.openGoalsPrefix}:{" "}
              {toPersianDigits(displayResult.goals.length)}
            </span>
          ) : null}
        </div>

        {!isAccomplished ? (
          <div className="flex flex-col gap-2.5 p-3.5">
            {hasError && checkResult?.error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2.5 text-xs leading-[1.75] text-destructive-foreground"
              >
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={2}
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-sans font-bold">
                    خط {toPersianDigits(checkResult.error.line)}
                  </span>
                  <span>{checkResult.error.messageFa}</span>
                </div>
              </div>
            ) : isIncomplete ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-hint-border bg-hint-surface px-3 py-2.5 text-xs leading-[1.75] text-hint-foreground"
              >
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={2}
                  className="mt-0.5 size-4 shrink-0 text-hint"
                />
                <span>اثبات هنوز کامل نشده است؛ هدف باقی‌مانده را ببندید.</span>
              </div>
            ) : null}

            {displayResult.goals.map((goal, idx) => {
              const grouped = groupHypotheses(goal.hypotheses);
              return (
                <div
                  key={idx}
                  dir="ltr"
                  className="overflow-x-auto rounded-xl border border-border bg-surface-code px-3 py-2.5 text-left font-mono text-xs leading-[1.65]"
                >
                  {displayResult.goals.length > 1 ? (
                    <div className="mb-1 text-[11px] font-semibold text-muted-foreground">
                      Goal {idx + 1} / {displayResult.goals.length}
                    </div>
                  ) : null}

                  {grouped.length > 0 ? (
                    <div className="flex flex-col gap-0.5">
                      {grouped.map((hyp) => (
                        <div key={hyp.names} className="whitespace-pre">
                          <span className="text-foreground">{hyp.names}</span>
                          <span className="text-code-comment"> : </span>
                          <span className="text-code-type">{hyp.type}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div
                    className={cn(
                      "whitespace-pre",
                      grouped.length > 0 && "mt-2 border-t border-border pt-2"
                    )}
                  >
                    <span className="font-normal text-code-symbol">⊢ </span>
                    <span className="font-medium text-foreground">
                      {goal.target}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </section>
    </div>
  );
}

