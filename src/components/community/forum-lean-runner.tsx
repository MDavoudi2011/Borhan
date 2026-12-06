"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  CornerDownLeft,
  Play,
} from "lucide-react";
import type { ProofTokenKind } from "@/components/ui/proof-block";
import { COMMUNITY_COPY } from "@/data/community";
import { checkLeanProof, type CheckResult } from "@/engine/lean-checker";
import { toProofLines } from "@/engine/lean-tokenizer";
import { toPersianDigits } from "@/lib/format";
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
  mode: "question" | "answer";
  onCompleteInAnswer?: (code: string) => void;
}

export function ForumLeanRunner({
  code,
  mode,
  onCompleteInAnswer,
}: ForumLeanRunnerProps) {
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);

  const lines = useMemo(
    () => toProofLines(code.replace(/\r\n/g, "\n").split("\n")),
    [code]
  );

  function handleRun(): void {
    setResult(checkLeanProof(code));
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <Code2
            aria-hidden="true"
            strokeWidth={1.85}
            className="size-4 text-primary"
          />
          <span className="text-xs font-semibold text-foreground">
            {COMMUNITY_COPY.leanRunner.codeHeaderTitle}
          </span>
          <span
            dir="ltr"
            className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline"
          >
            Lean 4
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check
                aria-hidden="true"
                strokeWidth={2}
                className="size-3.5 text-success"
              />
            ) : (
              <Copy aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
            )}
            <span>
              {copied
                ? COMMUNITY_COPY.leanRunner.copiedLabel
                : COMMUNITY_COPY.leanRunner.copyLabel}
            </span>
          </button>

          {onCompleteInAnswer ? (
            <button
              type="button"
              onClick={() => onCompleteInAnswer(code)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-input bg-card px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CornerDownLeft
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 text-primary"
              />
              <span>{COMMUNITY_COPY.leanRunner.completeInAnswer}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleRun}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-primary-border bg-primary px-3 text-xs font-bold text-primary-foreground shadow-[1.5px_1.5px_0_0_var(--primary-border)] transition-[background-color,transform,box-shadow] duration-150 hover:bg-primary-hover active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Play aria-hidden="true" strokeWidth={2.2} className="size-3.5" />
            <span>
              {result
                ? COMMUNITY_COPY.leanRunner.rerunLabel
                : mode === "question"
                  ? COMMUNITY_COPY.leanRunner.runAndCheck
                  : COMMUNITY_COPY.leanRunner.runAnswerCheck}
            </span>
          </button>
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
            <div className="flex items-center gap-2 text-xs font-bold text-success-foreground sm:text-sm">
              <CheckCircle2
                aria-hidden="true"
                strokeWidth={2.2}
                className="size-4 shrink-0 text-success"
              />
              <span>{COMMUNITY_COPY.leanRunner.verifiedStatus}</span>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {result.error ? (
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
              ) : null}

              {result.goals.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
                    <span>
                      {COMMUNITY_COPY.leanRunner.openGoalsPrefix}:{" "}
                      {toPersianDigits(result.goals.length)}
                    </span>
                    <span dir="ltr" className="font-mono">
                      Tactic state
                    </span>
                  </div>
                  {result.goals.map((goal, idx) => (
                    <div
                      key={idx}
                      dir="ltr"
                      className="overflow-x-auto rounded-lg border border-border bg-surface-code px-3 py-2 text-left font-mono text-xs leading-6"
                    >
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
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

