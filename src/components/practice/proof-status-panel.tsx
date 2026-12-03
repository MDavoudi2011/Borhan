import Link from "next/link";
import { AlertCircle, CheckCircle2, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { XpAmount } from "@/components/ui/xp-amount";
import { PRACTICE_COPY } from "@/data/practice";
import type { CheckResult } from "@/engine/lean-checker";
import { toPersianDigits } from "@/lib/format";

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

export function ProofStatusPanel({
  result,
  rewardState,
}: ProofStatusPanelProps) {
  const isAccomplished = Boolean(result?.ok && result.accomplished);
  const hasError = Boolean(result?.error);

  return (
    <section
      aria-label={PRACTICE_COPY.workspace.statusHeading}
      className="flex min-h-0 flex-1 flex-col overflow-hidden bg-card"
    >
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Terminal
            aria-hidden="true"
            strokeWidth={1.85}
            className="size-3.5 text-primary"
          />
          <span>{PRACTICE_COPY.workspace.statusHeading}</span>
        </span>

        {result && !isAccomplished && result.goals.length > 0 ? (
          <span className="font-sans text-[11px] font-medium text-muted-foreground">
            {PRACTICE_COPY.workspace.openGoalsPrefix}:{" "}
            {toPersianDigits(result.goals.length)}
          </span>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {!result ? (
          <p className="text-xs leading-[1.85] text-muted-foreground">
            {PRACTICE_COPY.workspace.readyHint}
          </p>
        ) : isAccomplished ? (
          <div className="animate-step-enter flex flex-col gap-2.5 rounded-xl border border-success-border bg-success-surface p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                className="font-mono text-xs font-medium text-success-foreground/85"
              >
                {PRACTICE_COPY.workspace.verifiedSub}
              </span>
            </div>

            {rewardState.kind === "awarded" ? (
              <XpAmount
                amount={rewardState.xpAwarded}
                showUnit
                unitLabel={PRACTICE_COPY.daily.xpUnit}
                className="w-fit rounded-lg bg-success/15 px-2.5 py-1 text-xs font-bold text-success-foreground"
              />
            ) : rewardState.kind === "review" ? (
              <span className="text-xs font-medium text-success-foreground/90">
                {PRACTICE_COPY.workspace.reviewCompleted}
              </span>
            ) : rewardState.kind === "saving" ? (
              <span className="text-xs text-success-foreground/85">
                {PRACTICE_COPY.workspace.savingReward}
              </span>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 pt-1 lg:hidden">
              <Button
                variant="outline"
                size="sm"
                render={<Link href="/practice" />}
                nativeButton={false}
                className="flex-1 border-success-border bg-card text-foreground hover:bg-background"
              >
                {PRACTICE_COPY.workspace.backToPractice}
              </Button>
              {rewardState.kind === "guest" ? (
                <Button
                  size="sm"
                  render={<Link href="/login" />}
                  nativeButton={false}
                  className="shrink-0"
                >
                  {PRACTICE_COPY.workspace.guestCta}
                </Button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {hasError && result.error ? (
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
                    خط {toPersianDigits(result.error.line)}
                  </span>
                  <span>{result.error.messageFa}</span>
                </div>
              </div>
            ) : null}

            {result.goals.map((goal, idx) => {
              const grouped = groupHypotheses(goal.hypotheses);
              return (
                <div
                  key={idx}
                  dir="ltr"
                  className="overflow-x-auto rounded-xl border border-border bg-surface-code px-3 py-2.5 text-left font-mono text-xs leading-[1.65]"
                >
                  {result.goals.length > 1 ? (
                    <div className="mb-1 text-[11px] font-semibold text-muted-foreground">
                      Goal {idx + 1} / {result.goals.length}
                    </div>
                  ) : null}

                  <div className="space-y-0.5">
                    {grouped.map((hyp) => (
                      <div key={hyp.names} className="whitespace-pre">
                        <span className="text-foreground">{hyp.names}</span>
                        <span className="text-code-comment"> : </span>
                        <span className="text-code-type">{hyp.type}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-2 border-t border-border pt-2 whitespace-pre">
                    <span className="font-normal text-code-symbol">⊢ </span>
                    <span className="font-medium text-foreground">
                      {goal.target}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
