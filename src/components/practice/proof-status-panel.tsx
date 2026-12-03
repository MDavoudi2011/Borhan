import { AlertCircle, CheckCircle2, Terminal, Zap } from "lucide-react";
import { PRACTICE_COPY } from "@/data/practice";
import type { CheckResult } from "@/engine/lean-checker";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export type WorkspaceRewardState =
  | { readonly kind: "idle" }
  | { readonly kind: "saving" }
  | { readonly kind: "awarded"; readonly xpAwarded: number }
  | { readonly kind: "review" }
  | { readonly kind: "guest"; readonly potentialXp: number };

export interface ProofStatusPanelProps {
  result: CheckResult | null;
  rewardState: WorkspaceRewardState;
}

export function ProofStatusPanel({
  result,
  rewardState,
}: ProofStatusPanelProps) {
  const isAccomplished = Boolean(result?.ok && result.accomplished);
  const hasError = Boolean(result?.error);

  return (
    <section
      aria-label={PRACTICE_COPY.workspace.statusHeading}
      className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border bg-card"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Terminal aria-hidden="true" strokeWidth={1.85} className="size-3.5 text-primary" />
          <span>{PRACTICE_COPY.workspace.statusHeading}</span>
        </span>

        {result && !isAccomplished && result.goals.length > 0 ? (
          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
            {PRACTICE_COPY.workspace.openGoalsPrefix}:{" "}
            {toPersianDigits(result.goals.length)}
          </span>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {!result ? (
          <p className="text-xs leading-[1.85] text-muted-foreground">
            {PRACTICE_COPY.workspace.readyHint}
          </p>
        ) : isAccomplished ? (
          <div className="animate-step-enter flex flex-col gap-3 rounded-xl border border-success-border bg-success-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-success-foreground">
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={2.25}
                  className="size-5 shrink-0 text-success"
                />
                <span>{PRACTICE_COPY.workspace.verifiedTitle}</span>
              </span>
              <span
                dir="ltr"
                className="font-mono text-xs font-semibold text-success-foreground/85"
              >
                {PRACTICE_COPY.workspace.verifiedSub}
              </span>
            </div>

            {rewardState.kind === "awarded" ? (
              <span className="inline-flex w-fit items-center gap-1 rounded-lg bg-success/15 px-2.5 py-1 text-xs font-bold text-success-foreground tabular-nums">
                <Zap aria-hidden="true" strokeWidth={2} className="size-3.5" />
                <span>
                  +{toPersianDigits(rewardState.xpAwarded)}{" "}
                  {PRACTICE_COPY.daily.xpUnit}
                </span>
              </span>
            ) : rewardState.kind === "review" ? (
              <span className="text-xs font-medium text-success-foreground/90">
                {PRACTICE_COPY.workspace.reviewCompleted}
              </span>
            ) : rewardState.kind === "saving" ? (
              <span className="text-xs text-success-foreground/85">
                {PRACTICE_COPY.workspace.savingReward}
              </span>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {hasError && result.error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-3 text-xs leading-[1.8] text-destructive-foreground"
              >
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={2}
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-bold tabular-nums">
                    خط {toPersianDigits(result.error.line)}
                  </span>
                  <span>{result.error.messageFa}</span>
                </div>
              </div>
            ) : null}

            {result.goals.map((goal, idx) => (
              <div
                key={idx}
                dir="ltr"
                className={cn(
                  "overflow-x-auto rounded-xl border border-border bg-surface-code px-3.5 py-3 text-left font-mono text-xs leading-6"
                )}
              >
                {result.goals.length > 1 ? (
                  <div className="mb-1 text-[11px] font-semibold text-muted-foreground">
                    Goal {idx + 1} / {result.goals.length}
                  </div>
                ) : null}

                {goal.hypotheses.map((hyp) => (
                  <div key={hyp.name} className="whitespace-pre">
                    <span className="text-foreground">{hyp.name}</span>
                    <span className="text-code-comment"> : </span>
                    <span className="text-code-type">{hyp.type}</span>
                  </div>
                ))}

                <div className="mt-1.5 border-t border-border pt-1.5 whitespace-pre">
                  <span className="font-semibold text-code-symbol">⊢ </span>
                  <span className="font-semibold text-foreground">
                    {goal.target}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
