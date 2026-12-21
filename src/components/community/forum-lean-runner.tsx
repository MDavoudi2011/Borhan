"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CornerDownLeft,
  Loader2,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LeanEngineBadge } from "@/components/ui/lean-engine-badge";
import type { ProofTokenKind } from "@/components/ui/proof-block";
import { COMMUNITY_COPY } from "@/data/community";
import { toProofLines } from "@/engine/lean-tokenizer";
import { toPersianDigits } from "@/lib/format";
import { checkLeanProofRemote } from "@/lib/lean/client";
import type { HybridLeanCheckResult } from "@/lib/lean/types";
import { cn } from "@/lib/utils";

const TOKEN_CLASSES: Record<ProofTokenKind, string> = {
  plain: "text-foreground",
  keyword: "font-semibold text-code-keyword",
  symbol: "font-normal text-code-symbol",
  type: "font-medium text-code-type",
  comment: "text-code-comment",
};

interface GroupedHyp {
  readonly names: string;
  readonly type: string;
}

function groupHyps(
  hyps: readonly { readonly name: string; readonly type: string }[]
): GroupedHyp[] {
  const out: { names: string[]; type: string }[] = [];
  for (const h of hyps) {
    const prev = out[out.length - 1];
    if (prev && prev.type === h.type) {
      prev.names.push(h.name);
    } else {
      out.push({ names: [h.name], type: h.type });
    }
  }
  return out.map((g) => ({ names: g.names.join(" "), type: g.type }));
}

export interface ForumLeanRunnerProps {
  code: string;
  onCompleteInAnswer?: (code: string) => void;
}

export function ForumLeanRunner({
  code,
  onCompleteInAnswer,
}: ForumLeanRunnerProps) {
  const [result, setResult] = useState<HybridLeanCheckResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const runningRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const lines = useMemo(
    () => toProofLines(code.replace(/\r\n/g, "\n").split("\n")),
    [code]
  );

  async function handleRun(): Promise<void> {
    if (runningRef.current) return;
    runningRef.current = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRunning(true);

    try {
      const next = await checkLeanProofRemote({
        code,
        mode: "community",
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setResult(next);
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

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures safely.
    }
  }

  const isAccomplished = Boolean(result?.ok && result.accomplished);
  const errorLine = result?.error?.line;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-surface-code transition-colors duration-200",
        isAccomplished ? "border-success-border" : "border-border"
      )}
    >
      {/* Header bar: copy icon on right (start in RTL), reply & run controls on left (end in RTL) */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card/90 px-3 py-2">
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={
            copied
              ? COMMUNITY_COPY.leanRunner.copiedLabel
              : COMMUNITY_COPY.leanRunner.copyCodeAria
          }
          title={
            copied
              ? COMMUNITY_COPY.leanRunner.copiedLabel
              : COMMUNITY_COPY.leanRunner.copyCodeAria
          }
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copied ? (
            <Check
              aria-hidden="true"
              strokeWidth={2.2}
              className="size-4 text-success"
            />
          ) : (
            <Copy aria-hidden="true" strokeWidth={1.85} className="size-4" />
          )}
        </button>

        <div className="flex items-center gap-2">
          {onCompleteInAnswer ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onCompleteInAnswer(code)}
              className="min-h-[36px] px-3 text-xs font-semibold"
            >
              <CornerDownLeft
                aria-hidden="true"
                strokeWidth={2}
                className="size-3.5 text-primary"
              />
              <span>{COMMUNITY_COPY.leanRunner.replyLabel}</span>
            </Button>
          ) : null}

          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={isRunning}
            aria-busy={isRunning}
            onClick={() => void handleRun()}
            className="min-h-[36px] px-3.5 text-xs font-bold"
          >
            {isRunning ? (
              <Loader2
                aria-hidden="true"
                strokeWidth={2.2}
                className="size-3.5 animate-spin"
              />
            ) : (
              <Play aria-hidden="true" strokeWidth={2.2} className="size-3.5" />
            )}
            <span>
              {isRunning
                ? COMMUNITY_COPY.leanRunner.runningLabel
                : result
                  ? COMMUNITY_COPY.leanRunner.rerunLabel
                  : COMMUNITY_COPY.leanRunner.runLabel}
            </span>
          </Button>
        </div>
      </div>

      <div dir="ltr" className="overflow-x-auto px-3 py-3 text-left sm:px-4">
        <pre className="font-mono text-xs leading-6 tabular-nums sm:text-[13px] sm:leading-6">
          <code className="flex flex-col">
            {lines.map((line) => {
              const isErr = errorLine === line.lineNumber;
              return (
                <span
                  key={line.lineNumber}
                  className={cn(
                    "flex min-w-max items-baseline gap-3 rounded-xs px-1.5",
                    isErr && "bg-destructive-surface/70"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-5 shrink-0 select-none text-right text-[11px]",
                      isErr
                        ? "font-bold text-destructive"
                        : "text-muted-foreground"
                    )}
                  >
                    {line.lineNumber}
                  </span>
                  <span className="whitespace-pre">
                    {line.tokens.map((tok, i) => (
                      <span
                        key={`${line.lineNumber}-${i}`}
                        className={TOKEN_CLASSES[tok.kind ?? "plain"]}
                      >
                        {tok.text}
                      </span>
                    ))}
                  </span>
                </span>
              );
            })}
          </code>
        </pre>
      </div>

      {result ? (
        <div
          className={cn(
            "animate-step-enter border-t px-3 py-3 sm:px-4",
            isAccomplished
              ? "border-success-border bg-success-surface"
              : "border-border bg-card"
          )}
        >
          {isAccomplished ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-success-foreground sm:text-sm">
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-4 shrink-0 text-success"
                />
                <span>{COMMUNITY_COPY.leanRunner.verifiedStatus}</span>
              </div>
              <LeanEngineBadge engine={result.engine} />
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {result.error ? (
                result.warmingUp ? (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-lg border border-hint-border bg-hint-surface px-3 py-2 text-xs leading-[1.75] text-hint-foreground"
                  >
                    <Clock
                      aria-hidden="true"
                      strokeWidth={2}
                      className="mt-0.5 size-4 shrink-0 text-hint"
                    />
                    <span>{result.error.messageFa}</span>
                  </div>
                ) : (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive-border bg-destructive-surface px-3 py-2 text-xs leading-[1.75] text-destructive-foreground"
                  >
                    <AlertCircle
                      aria-hidden="true"
                      strokeWidth={2}
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                    />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-bold">
                        {COMMUNITY_COPY.leanRunner.errorLinePrefix}{" "}
                        {toPersianDigits(result.error.line)}
                      </span>
                      <span>{result.error.messageFa}</span>
                    </div>
                  </div>
                )
              ) : null}

              {result.goals.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
                    <span>
                      {COMMUNITY_COPY.leanRunner.openGoalsPrefix}:{" "}
                      {toPersianDigits(result.goals.length)}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <LeanEngineBadge engine={result.engine} />
                      <span dir="ltr" className="font-mono">
                        Tactic state
                      </span>
                    </div>
                  </div>
                  {result.goals.map((goal, idx) => (
                    <div
                      key={idx}
                      dir="ltr"
                      className="overflow-x-auto rounded-lg border border-border bg-surface-code px-3 py-2 text-left font-mono text-xs leading-6"
                    >
                      {goal.caseLabel ? (
                        <div className="mb-1 text-[11px] font-semibold text-code-keyword">
                          {goal.caseLabel}
                        </div>
                      ) : null}
                      {groupHyps(goal.hypotheses).map((h) => (
                        <div key={h.names} className="whitespace-pre">
                          <span className="text-foreground">{h.names}</span>
                          <span className="text-code-comment"> : </span>
                          <span className="text-code-type">{h.type}</span>
                        </div>
                      ))}
                      <div className="mt-1.5 border-t border-border pt-1.5 whitespace-pre">
                        <span className="text-code-symbol">⊢ </span>
                        <span className="font-medium text-foreground">
                          {goal.target}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex justify-end">
                  <LeanEngineBadge engine={result.engine} />
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
