import Link from "next/link";
import { CheckCircle2, Zap } from "lucide-react";
import type { WorkspaceRewardState } from "@/components/practice/proof-status-panel";
import { Button } from "@/components/ui/button";
import { FormattedText } from "@/components/ui/formatted-text";
import { ProofBlock } from "@/components/ui/proof-block";
import { DIFFICULTY_LABELS, PRACTICE_COPY } from "@/data/practice";
import { toProofLines } from "@/engine/lean-tokenizer";
import { toPersianDigits } from "@/lib/format";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DIFFICULTY_BADGE: Record<PracticeDifficulty, string> = {
  easy: "bg-success-surface text-success-foreground",
  medium: "bg-hint-surface text-hint-foreground",
  hard: "bg-destructive-surface text-destructive-foreground",
};

export interface ProblemStatementPanelProps {
  title: string;
  statement: string;
  difficulty: PracticeDifficulty;
  xpReward: number;
  starterCode: string;
  accomplished: boolean;
  rewardState: WorkspaceRewardState;
}

function extractHeaderLines(starterCode: string): string[] {
  const idx = starterCode.indexOf(":= by");
  const header = idx === -1 ? starterCode : starterCode.slice(0, idx + 5);
  return header.trim().split("\n");
}

export function ProblemStatementPanel({
  title,
  statement,
  difficulty,
  xpReward,
  starterCode,
  accomplished,
  rewardState,
}: ProblemStatementPanelProps) {
  const signatureLines = toProofLines(extractHeaderLines(starterCode));

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-md px-2.5 py-0.5 text-xs font-semibold",
              DIFFICULTY_BADGE[difficulty]
            )}
          >
            {DIFFICULTY_LABELS[difficulty]}
          </span>

          <span className="inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground tabular-nums">
            <Zap aria-hidden="true" strokeWidth={2} className="size-3.5 text-primary" />
            <span>
              +{toPersianDigits(xpReward)} {PRACTICE_COPY.daily.xpUnit}
            </span>
          </span>
        </div>

        <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
          {title}
        </h1>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-xs font-bold text-muted-foreground">
          {PRACTICE_COPY.workspace.statementHeading}
        </h2>
        <p className="text-sm leading-[1.95] text-foreground sm:text-[0.9375rem]">
          <FormattedText text={statement} />
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold text-muted-foreground">
          {PRACTICE_COPY.workspace.signatureLabel}
        </span>
        <ProofBlock lines={signatureLines} />
      </div>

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
