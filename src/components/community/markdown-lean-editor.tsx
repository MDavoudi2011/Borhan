"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  Trash2,
} from "lucide-react";
import { LeanCodeEditor } from "@/components/practice/lean-code-editor";
import { LeanEngineBadge } from "@/components/ui/lean-engine-badge";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { COMMUNITY_COPY } from "@/data/community";
import { toPersianDigits } from "@/lib/format";
import { checkLeanProofRemote } from "@/lib/lean/client";
import type { HybridLeanCheckResult } from "@/lib/lean/types";
import { cn } from "@/lib/utils";

export interface MarkdownLeanEditorProps {
  body: string;
  onBodyChange: (next: string) => void;
  bodyPlaceholder: string;
  bodyMinRows?: number;
  leanCode: string;
  codeEnabled: boolean;
  onCodeEnabledChange: (enabled: boolean) => void;
  onLeanCodeChange: (next: string) => void;
  defaultLeanTemplate?: string;
  showVerifiedPreviewHint?: boolean;
  bodyId?: string;
}

export function MarkdownLeanEditor({
  body,
  onBodyChange,
  bodyPlaceholder,
  bodyMinRows = 5,
  leanCode,
  codeEnabled,
  onCodeEnabledChange,
  onLeanCodeChange,
  defaultLeanTemplate = COMMUNITY_COPY.composer.starterLeanTemplate,
  showVerifiedPreviewHint = false,
  bodyId,
}: MarkdownLeanEditorProps) {
  const [showPreview, setShowPreview] = useState(false);
  const [checkResult, setCheckResult] = useState<HybridLeanCheckResult | null>(
    null
  );
  const [isRunning, setIsRunning] = useState(false);
  const runningRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function cancelPendingRun(): void {
    abortRef.current?.abort();
    abortRef.current = null;
    runningRef.current = false;
    setIsRunning(false);
  }

  function handleToggleCode(): void {
    if (codeEnabled) {
      cancelPendingRun();
      onCodeEnabledChange(false);
      onLeanCodeChange("");
      setCheckResult(null);
      return;
    }
    onCodeEnabledChange(true);
    if (!leanCode.trim()) {
      onLeanCodeChange(defaultLeanTemplate);
    }
  }

  async function handleRunCheck(): Promise<void> {
    if (runningRef.current) return;
    runningRef.current = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRunning(true);

    try {
      const next = await checkLeanProofRemote({
        code: leanCode,
        mode: "community",
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setCheckResult(next);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      runningRef.current = false;
      setIsRunning(false);
    }
  }

  function handleResetCode(): void {
    cancelPendingRun();
    onLeanCodeChange(defaultLeanTemplate);
    setCheckResult(null);
  }

  const isVerified = Boolean(checkResult?.ok && checkResult.accomplished);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-xl border border-input bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/45 px-3 py-2">
          <button
            type="button"
            aria-pressed={showPreview}
            onClick={() => setShowPreview((prev) => !prev)}
            className={cn(
              "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              showPreview
                ? "bg-primary/12 text-primary"
                : "bg-card text-foreground hover:bg-muted"
            )}
          >
            <Eye aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
            <span>{COMMUNITY_COPY.composer.livePreviewToggle}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleCode}
            className={cn(
              "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors",
              codeEnabled
                ? "border-destructive-border/70 bg-destructive-surface/50 text-destructive-foreground hover:bg-destructive-surface"
                : "border-border bg-card text-foreground hover:bg-muted"
            )}
          >
            {codeEnabled ? (
              <Trash2 aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
            ) : (
              <Code2
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 text-primary"
              />
            )}
            <span>
              {codeEnabled
                ? COMMUNITY_COPY.composer.removeCodeLabel
                : COMMUNITY_COPY.composer.attachCodeLabel}
            </span>
          </button>
        </div>

        <div
          className={cn(
            showPreview &&
              "grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-x-reverse md:divide-y-0"
          )}
        >
          <textarea
            id={bodyId}
            value={body}
            onChange={(e) => onBodyChange(e.target.value)}
            rows={bodyMinRows}
            placeholder={bodyPlaceholder}
            className="w-full resize-y bg-transparent px-4 py-3.5 text-sm leading-[1.9] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />

          {showPreview ? (
            <div className="min-h-[140px] bg-secondary/20 px-4 py-3.5 text-sm leading-[1.9]">
              {body.trim() ? (
                <LazyMathText
                  text={body}
                  className="text-sm leading-[1.9] text-foreground"
                />
              ) : (
                <span className="text-sm leading-[1.9] text-muted-foreground">
                  {COMMUNITY_COPY.composer.previewEmpty}
                </span>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {codeEnabled ? (
        <div className="flex flex-col gap-2">
          <div className="flex h-[210px] flex-col overflow-hidden rounded-xl border border-border">
            <LeanCodeEditor
              value={leanCode}
              onChange={(next) => {
                onLeanCodeChange(next);
                if (checkResult) setCheckResult(null);
              }}
              onRun={() => void handleRunCheck()}
              onReset={handleResetCode}
              errorLine={checkResult?.error?.line}
              isRunning={isRunning}
            />
          </div>

          {checkResult ? (
            isVerified ? (
              <div className="animate-step-enter flex flex-wrap items-center justify-between gap-2 rounded-xl border border-success-border bg-success-surface px-3 py-2.5 text-xs font-semibold text-success-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    aria-hidden="true"
                    strokeWidth={2.2}
                    className="size-4 shrink-0 text-success"
                  />
                  <span>
                    {showVerifiedPreviewHint
                      ? COMMUNITY_COPY.composer.verifiedPreviewReady
                      : COMMUNITY_COPY.leanRunner.verifiedStatus}
                  </span>
                </div>
                <LeanEngineBadge engine={checkResult.engine} />
              </div>
            ) : (
              <div className="animate-step-enter flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
                <div className="flex justify-end">
                  <LeanEngineBadge engine={checkResult.engine} />
                </div>

                {checkResult.error ? (
                  checkResult.warmingUp ? (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-lg border border-hint-border bg-hint-surface px-3 py-2 text-xs text-hint-foreground"
                    >
                      <Clock
                        aria-hidden="true"
                        strokeWidth={2}
                        className="mt-0.5 size-4 shrink-0 text-hint"
                      />
                      <span>{checkResult.error.messageFa}</span>
                    </div>
                  ) : (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-destructive-border bg-destructive-surface px-3 py-2 text-xs text-destructive-foreground"
                    >
                      <AlertCircle
                        aria-hidden="true"
                        strokeWidth={2}
                        className="mt-0.5 size-4 shrink-0 text-destructive"
                      />
                      <span>
                        <strong>
                          {COMMUNITY_COPY.leanRunner.errorLinePrefix}{" "}
                          {toPersianDigits(checkResult.error.line)}:
                        </strong>{" "}
                        {checkResult.error.messageFa}
                      </span>
                    </div>
                  )
                ) : null}

                {checkResult.goals.length > 0 ? (
                  <div
                    dir="ltr"
                    className="overflow-x-auto rounded-lg border border-border bg-surface-code px-3 py-2 text-left font-mono text-xs leading-6"
                  >
                    {checkResult.goals[0].caseLabel ? (
                      <div className="mb-1 text-[11px] font-semibold text-code-keyword">
                        {checkResult.goals[0].caseLabel}
                      </div>
                    ) : null}
                    {checkResult.goals[0].hypotheses.map((h) => (
                      <div key={h.name} className="whitespace-pre">
                        <span className="text-foreground">{h.name}</span>
                        <span className="text-code-comment"> : </span>
                        <span className="text-code-type">{h.type}</span>
                      </div>
                    ))}
                    <div className="mt-1 border-t border-border pt-1 whitespace-pre">
                      <span className="text-code-symbol">⊢ </span>
                      <span className="font-medium text-foreground">
                        {checkResult.goals[0].target}
                      </span>
                    </div>
                  </div>
                ) : null}

                {showVerifiedPreviewHint ? (
                  <p className="text-[11px] leading-[1.7] text-muted-foreground">
                    {COMMUNITY_COPY.composer.unverifiedPreviewHint}
                  </p>
                ) : null}
              </div>
            )
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
