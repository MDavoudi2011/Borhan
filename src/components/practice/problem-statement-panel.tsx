import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { WorkspaceRewardState } from "@/components/practice/proof-status-panel";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/ui/math-text";
import { PRACTICE_COPY } from "@/data/practice";

export interface ProblemStatementPanelProps {
  statement: string;
  accomplished: boolean;
  rewardState: WorkspaceRewardState;
}

export function ProblemStatementPanel({
  statement,
  accomplished,
  rewardState,
}: ProblemStatementPanelProps) {
  return (
    <div className="flex flex-col gap-5 p-5 sm:p-6">
      <MathText
        text={statement}
        className="text-sm text-foreground sm:text-[0.9375rem]"
      />

      {accomplished ? (
        <div className="animate-step-enter flex flex-col gap-3.5 rounded-2xl border border-success-border bg-success-surface p-4">
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              aria-hidden="true"
              strokeWidth={2.25}
              className="size-5 shrink-0 text-success"
            />
            <span className="text-sm font-bold text-success-foreground">
              {PRACTICE_COPY.workspace.verifiedTitle}
            </span>
          </div>

          {rewardState.kind === "guest" ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-success-border/60 pt-3">
              <p className="min-w-0 flex-1 text-xs leading-[1.8] text-success-foreground/90">
                {PRACTICE_COPY.workspace.guestHint}
              </p>
              <Button
                size="sm"
                render={<Link href="/login" />}
                nativeButton={false}
                className="shrink-0"
              >
                {PRACTICE_COPY.workspace.guestCta}
              </Button>
            </div>
          ) : null}

          <Button
            variant="outline"
            size="sm"
            render={<Link href="/practice" />}
            nativeButton={false}
            className="w-full border-success-border bg-card text-foreground hover:bg-background"
          >
            {PRACTICE_COPY.workspace.backToPractice}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
