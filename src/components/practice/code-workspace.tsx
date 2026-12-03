"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Play, RotateCcw } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { LeanCodeEditor } from "@/components/practice/lean-code-editor";
import { ProblemStatementPanel } from "@/components/practice/problem-statement-panel";
import {
  ProofStatusPanel,
  type WorkspaceRewardState,
} from "@/components/practice/proof-status-panel";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_LABELS, PRACTICE_COPY } from "@/data/practice";
import { checkLeanProof, type CheckResult } from "@/engine/lean-checker";
import {
  markGuestDailyCompleted,
  markGuestExerciseCompleted,
} from "@/engine/practice-storage";
import { useProgress } from "@/engine/use-progress";
import { createClient } from "@/lib/supabase/client";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface CodeWorkspaceProps {
  mode: "daily" | "exercise";
  entityId: string;
  title: string;
  statement: string;
  difficulty: PracticeDifficulty;
  xpReward: number;
  starterCode: string;
}

export function CodeWorkspace({
  mode,
  entityId,
  title,
  statement,
  difficulty,
  xpReward,
  starterCode,
}: CodeWorkspaceProps) {
  const { user } = useAuth();
  const { refreshRemoteProgress } = useProgress();
  const [code, setCode] = useState(starterCode);
  const [mobileTab, setMobileTab] = useState<"statement" | "editor">("editor");
  const initialPreview = useMemo(() => {
    const withoutSorry = starterCode.replace(/\bsorry\b/g, "");
    return checkLeanProof(withoutSorry);
  }, [starterCode]);

  const [result, setResult] = useState<CheckResult | null>(initialPreview);
  const [rewardState, setRewardState] = useState<WorkspaceRewardState>({
    kind: "idle",
  });
  const claimedRef = useRef(false);

  const persistCompletion = useCallback(() => {
    if (claimedRef.current) return;
    claimedRef.current = true;

    if (!user) {
      if (mode === "daily") markGuestDailyCompleted(entityId);
      else markGuestExerciseCompleted(entityId);
      setRewardState({ kind: "guest", potentialXp: xpReward });
      return;
    }

    setRewardState({ kind: "saving" });
    const supabase = createClient();
    const rpc =
      mode === "daily"
        ? supabase.rpc("complete_daily_challenge", { p_challenge_id: entityId })
        : supabase.rpc("complete_practice_exercise", { p_exercise_id: entityId });

    void Promise.resolve(rpc)
      .then(async ({ data, error }) => {
        if (error) {
          setRewardState({ kind: "review" });
          return;
        }
        const row = data?.[0];
        if (row?.newly_completed && row.xp_awarded > 0) {
          setRewardState({ kind: "awarded", xpAwarded: row.xp_awarded });
          await refreshRemoteProgress();
        } else {
          setRewardState({ kind: "review" });
        }
      })
      .catch(() => {
        setRewardState({ kind: "review" });
      });
  }, [user, mode, entityId, xpReward, refreshRemoteProgress]);

  const handleRun = useCallback(() => {
    const check = checkLeanProof(code, starterCode);
    setResult(check);
    if (check.ok && check.accomplished) {
      persistCompletion();
    }
  }, [code, starterCode, persistCompletion]);

  function handleReset(): void {
    setCode(starterCode);
    setResult(initialPreview);
  }

  const accomplished = Boolean(result?.ok && result.accomplished);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex h-[57px] shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            render={<Link href="/practice" />}
            nativeButton={false}
            aria-label={PRACTICE_COPY.workspace.backAriaLabel}
          >
            <ArrowRight strokeWidth={1.75} className="size-4" />
          </Button>
          <span className="truncate text-sm font-bold text-foreground sm:text-base">
            {title}
          </span>
          <span className="hidden shrink-0 rounded-md bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground sm:inline">
            {DIFFICULTY_LABELS[difficulty]}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            title={PRACTICE_COPY.workspace.resetLabel}
            aria-label={PRACTICE_COPY.workspace.resetLabel}
            className="gap-1.5 px-2.5 sm:px-3"
          >
            <RotateCcw aria-hidden="true" strokeWidth={1.75} className="size-4" />
            <span className="hidden sm:inline">
              {PRACTICE_COPY.workspace.resetLabel}
            </span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleRun}
            className="gap-1.5 px-3.5 sm:px-4"
          >
            <Play aria-hidden="true" strokeWidth={2} className="size-3.5" />
            <span>{PRACTICE_COPY.workspace.runLabel}</span>
          </Button>
        </div>
      </header>

      <div className="grid shrink-0 grid-cols-2 border-b border-border bg-card p-1.5 lg:hidden">
        {(["statement", "editor"] as const).map((tab) => {
          const active = mobileTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setMobileTab(tab)}
              className={cn(
                "min-h-[40px] rounded-lg text-xs font-semibold transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab === "statement"
                ? PRACTICE_COPY.workspace.tabStatement
                : PRACTICE_COPY.workspace.tabEditor}
            </button>
          );
        })}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <aside
          className={cn(
            "min-h-0 overflow-y-auto border-border bg-background lg:col-span-5 lg:block lg:border-e",
            mobileTab === "statement" ? "block" : "hidden"
          )}
        >
          <ProblemStatementPanel
            title={title}
            statement={statement}
            difficulty={difficulty}
            xpReward={xpReward}
            starterCode={starterCode}
            accomplished={accomplished}
            rewardState={rewardState}
          />
        </aside>

        <div
          className={cn(
            "min-h-0 min-w-0 flex-col lg:col-span-7 lg:flex",
            mobileTab === "editor" ? "flex" : "hidden"
          )}
        >
          <div className="flex min-h-0 flex-[62] flex-col">
            <LeanCodeEditor
              value={code}
              onChange={setCode}
              onRun={handleRun}
              errorLine={result?.error?.line}
            />
          </div>
          <div className="flex min-h-0 flex-[38] flex-col">
            <ProofStatusPanel result={result} rewardState={rewardState} />
          </div>
        </div>
      </div>
    </div>
  );
}
