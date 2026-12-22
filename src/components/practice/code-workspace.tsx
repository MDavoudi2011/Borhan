"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { LeanCodeEditor } from "@/components/practice/lean-code-editor";
import { PaneResizer } from "@/components/practice/pane-resizer";
import { PracticeCompleteCard } from "@/components/practice/practice-complete-card";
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
import { clearAppCachePrefix } from "@/lib/app-cache";
import { checkLeanProofRemote, triggerLeanWarmup } from "@/lib/lean/client";
import type { HybridLeanCheckResult } from "@/lib/lean/types";
import { createClient } from "@/lib/supabase/client";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DEFAULT_STATEMENT_PCT = 50;
const MIN_STATEMENT_PCT = 24;
const MAX_STATEMENT_PCT = 65;

const DEFAULT_EDITOR_PCT = 50;
const MIN_EDITOR_PCT = 25;
const MAX_EDITOR_PCT = 78;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface CodeWorkspaceProps {
  mode: "daily" | "exercise";
  entityId: string;
  exerciseSlug?: string;
  title: string;
  statement: string;
  difficulty: PracticeDifficulty;
  xpReward: number;
  starterCode: string;
}

export function CodeWorkspace({
  mode,
  entityId,
  exerciseSlug,
  title,
  statement,
  difficulty,
  xpReward,
  starterCode,
}: CodeWorkspaceProps) {
  const { user } = useAuth();
  const { effectiveStreak, refreshRemoteProgress } = useProgress();
  const [code, setCode] = useState(starterCode);
  const [mobileTab, setMobileTab] = useState<"statement" | "editor">("statement");
  const [statementPct, setStatementPct] = useState(DEFAULT_STATEMENT_PCT);
  const [editorPct, setEditorPct] = useState(DEFAULT_EDITOR_PCT);
  const [showCompletionView, setShowCompletionView] = useState(false);
  const [elapsedFormatted, setElapsedFormatted] = useState("0:01");

  const splitContainerRef = useRef<HTMLDivElement>(null);
  const editorColumnRef = useRef<HTMLDivElement>(null);
  const startedAtRef = useRef<number | null>(null);
  const checkingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, [entityId]);

  useEffect(() => {
    triggerLeanWarmup();
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const initialPreview = useMemo(() => {
    const withoutSorry = starterCode.replace(/\bsorry\b/g, "");
    return checkLeanProof(withoutSorry);
  }, [starterCode]);

  const [result, setResult] = useState<HybridLeanCheckResult | CheckResult | null>(
    initialPreview
  );
  const [isChecking, setIsChecking] = useState(false);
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
      clearAppCachePrefix("practice:");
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
          console.error("[code-workspace] completion RPC failed:", error);
          claimedRef.current = false;
          setRewardState({ kind: "failed" });
          return;
        }
        const row = data?.[0];
        if (!row) {
          console.error("[code-workspace] completion RPC returned no row");
          claimedRef.current = false;
          setRewardState({ kind: "failed" });
          return;
        }
        clearAppCachePrefix("practice:");
        clearAppCachePrefix("leaderboard:");
        if (row.newly_completed) {
          setRewardState({ kind: "awarded", xpAwarded: row.xp_awarded });
          await refreshRemoteProgress();
        } else {
          setRewardState({ kind: "review" });
        }
      })
      .catch((error: unknown) => {
        console.error("[code-workspace] completion RPC error:", error);
        claimedRef.current = false;
        setRewardState({ kind: "failed" });
      });
  }, [user, mode, entityId, xpReward, refreshRemoteProgress]);

  const handleRetryCompletion = useCallback(() => {
    if (rewardState.kind !== "failed") return;
    claimedRef.current = false;
    persistCompletion();
  }, [rewardState.kind, persistCompletion]);

  const handleRun = useCallback(async () => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsChecking(true);

    try {
      const check = await checkLeanProofRemote({
        code,
        expectedStarterCode: starterCode,
        mode: "practice",
        slug: mode === "exercise" ? exerciseSlug : undefined,
        challengeId: mode === "daily" ? entityId : undefined,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setResult(check);
      if (check.ok && check.accomplished) {
        const started = startedAtRef.current ?? Date.now();
        setElapsedFormatted(formatDurationMMSS((Date.now() - started) / 1000));
        persistCompletion();
        setShowCompletionView(true);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      checkingRef.current = false;
      setIsChecking(false);
    }
  }, [code, starterCode, persistCompletion, mode, exerciseSlug, entityId]);

  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    checkingRef.current = false;
    setIsChecking(false);
    setCode(starterCode);
    setResult(initialPreview);
    setShowCompletionView(false);
    startedAtRef.current = Date.now();
  }, [starterCode, initialPreview]);

  const handleVerticalResize = useCallback((clientX: number) => {
    const container = splitContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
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
      <WorkspaceHeader
        mode={mode}
        title={title}
        difficulty={difficulty}
        xpReward={xpReward}
      />

      {showCompletionView ? (
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
          <PracticeCompleteCard
            mode={mode}
            title={title}
            difficulty={difficulty}
            rewardState={rewardState}
            elapsedFormatted={elapsedFormatted}
            streak={effectiveStreak}
            onRetryCompletion={handleRetryCompletion}
            onInspectCode={() => setShowCompletionView(false)}
          />
        </main>
      ) : (
        <>
          <div className="shrink-0 border-b border-border bg-card px-3 py-2 lg:hidden">
            <div
              role="tablist"
              aria-label="نمای محیط تمرین"
              className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/70 p-1"
            >
              {(["statement", "editor"] as const).map((tab) => {
                const active = mobileTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMobileTab(tab)}
                    className={cn(
                      "min-h-[44px] rounded-lg text-sm font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-card text-primary shadow-xs"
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
          </div>

          <div
            ref={splitContainerRef}
            className="flex min-h-0 flex-1 flex-col lg:h-[calc(100dvh-3.5rem)] lg:flex-row"
          >
            <aside
              style={{ ["--pane-statement" as string]: `${statementPct}%` }}
              className={cn(
                "min-h-0 flex-1 overflow-y-auto bg-background lg:block lg:w-[var(--pane-statement)] lg:flex-none",
                mobileTab === "statement" ? "block" : "hidden"
              )}
            >
              <ProblemStatementPanel
                statement={statement}
                communityAskHref={
                  exerciseSlug
                    ? `/community/new?exercise=${encodeURIComponent(exerciseSlug)}`
                    : undefined
                }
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
                  onRun={() => void handleRun()}
                  onReset={handleReset}
                  errorLine={result?.error?.line}
                  isRunning={isChecking}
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
                <ProofStatusPanel
                  result={result}
                  onOpenCompletion={
                    accomplished ? () => setShowCompletionView(true) : undefined
                  }
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
