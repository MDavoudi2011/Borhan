"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { LeanCodeEditor } from "@/components/practice/lean-code-editor";
import { PaneResizer } from "@/components/practice/pane-resizer";
import { ProblemStatementPanel } from "@/components/practice/problem-statement-panel";
import {
  ProofStatusPanel,
  type WorkspaceRewardState,
} from "@/components/practice/proof-status-panel";
import { WorkspaceHeader } from "@/components/practice/workspace-header";
import { PRACTICE_COPY } from "@/data/practice";
import { checkLeanProof, type CheckResult } from "@/engine/lean-checker";
import {
  markGuestDailyCompleted,
  markGuestExerciseCompleted,
} from "@/engine/practice-storage";
import { useProgress } from "@/engine/use-progress";
import { createClient } from "@/lib/supabase/client";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DEFAULT_STATEMENT_PCT = 40;
const MIN_STATEMENT_PCT = 24;
const MAX_STATEMENT_PCT = 60;

const DEFAULT_EDITOR_PCT = 60;
const MIN_EDITOR_PCT = 28;
const MAX_EDITOR_PCT = 78;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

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
  const [statementPct, setStatementPct] = useState(DEFAULT_STATEMENT_PCT);
  const [editorPct, setEditorPct] = useState(DEFAULT_EDITOR_PCT);

  const splitContainerRef = useRef<HTMLDivElement>(null);
  const editorColumnRef = useRef<HTMLDivElement>(null);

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

  const handleVerticalResize = useCallback((clientX: number) => {
    const container = splitContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    // RTL: statement column starts at the right edge and grows toward the left.
    const widthFromRight = rect.right - clientX;
    setStatementPct(
      clamp((widthFromRight / rect.width) * 100, MIN_STATEMENT_PCT, MAX_STATEMENT_PCT)
    );
  }, []);

  const handleHorizontalResize = useCallback((_clientX: number, clientY: number) => {
    const column = editorColumnRef.current;
    if (!column) return;
    const rect = column.getBoundingClientRect();
    if (rect.height <= 0) return;
    const heightFromTop = clientY - rect.top;
    setEditorPct(
      clamp((heightFromTop / rect.height) * 100, MIN_EDITOR_PCT, MAX_EDITOR_PCT)
    );
  }, []);

  const accomplished = Boolean(result?.ok && result.accomplished);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <WorkspaceHeader onReset={handleReset} onRun={handleRun} />

      <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-border bg-card p-1.5 lg:hidden">
        {(["statement", "editor"] as const).map((tab) => {
          const active = mobileTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setMobileTab(tab)}
              className={cn(
                "min-h-[44px] rounded-lg text-xs font-semibold transition-colors",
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

      <div
        ref={splitContainerRef}
        className="flex min-h-0 flex-1 flex-col lg:h-[calc(100dvh-4rem)] lg:flex-row"
      >
        <aside
          style={{ ["--pane-statement" as string]: `${statementPct}%` }}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto bg-background lg:flex-none lg:w-[var(--pane-statement)] lg:block",
            mobileTab === "statement" ? "block" : "hidden"
          )}
        >
          <ProblemStatementPanel
            mode={mode}
            title={title}
            statement={statement}
            difficulty={difficulty}
            xpReward={xpReward}
            accomplished={accomplished}
            rewardState={rewardState}
          />
        </aside>

        <PaneResizer
          orientation="vertical"
          ariaLabel="تغییر عرض ستون صورت مسئله و ویرایشگر"
          valueNow={statementPct}
          valueMin={MIN_STATEMENT_PCT}
          valueMax={MAX_STATEMENT_PCT}
          onResize={handleVerticalResize}
          onStep={(delta) =>
            setStatementPct((prev) =>
              clamp(prev + delta, MIN_STATEMENT_PCT, MAX_STATEMENT_PCT)
            )
          }
          onReset={() => setStatementPct(DEFAULT_STATEMENT_PCT)}
          className="hidden lg:block"
        />

        <div
          ref={editorColumnRef}
          className={cn(
            "min-h-0 min-w-0 flex-1 flex-col lg:flex",
            mobileTab === "editor" ? "flex" : "hidden"
          )}
        >
          <div
            style={{ height: `${editorPct}%` }}
            className="flex min-h-0 shrink-0 flex-col"
          >
            <LeanCodeEditor
              value={code}
              onChange={setCode}
              onRun={handleRun}
              errorLine={result?.error?.line}
            />
          </div>

          <PaneResizer
            orientation="horizontal"
            ariaLabel="تغییر ارتفاع ویرایشگر کد و وضعیت اثبات"
            valueNow={editorPct}
            valueMin={MIN_EDITOR_PCT}
            valueMax={MAX_EDITOR_PCT}
            onResize={handleHorizontalResize}
            onStep={(delta) =>
              setEditorPct((prev) =>
                clamp(prev + delta, MIN_EDITOR_PCT, MAX_EDITOR_PCT)
              )
            }
            onReset={() => setEditorPct(DEFAULT_EDITOR_PCT)}
          />

          <div className="flex min-h-0 flex-1 flex-col">
            <ProofStatusPanel result={result} rewardState={rewardState} />
          </div>
        </div>
      </div>
    </div>
  );
}
