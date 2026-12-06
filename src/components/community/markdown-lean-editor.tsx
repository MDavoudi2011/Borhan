"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Eye,
  PenLine,
  Trash2,
} from "lucide-react";
import { LeanCodeEditor } from "@/components/practice/lean-code-editor";
import { MathText } from "@/components/ui/math-text";
import { COMMUNITY_COPY } from "@/data/community";
import { checkLeanProof, type CheckResult } from "@/engine/lean-checker";
import { toPersianDigits } from "@/lib/format";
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
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null);

  function handleToggleCode(): void {
    if (codeEnabled) {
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

  function handleRunCheck(): void {
    setCheckResult(checkLeanProof(leanCode));
  }

  function handleResetCode(): void {
    onLeanCodeChange(defaultLeanTemplate);
    setCheckResult(null);
  }

  const isVerified = Boolean(checkResult?.ok && checkResult.accomplished);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-xl border border-input bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/45 px-2.5 py-1.5">
          <div role="tablist" className="flex items-center gap-1">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "write"}
              onClick={() => setTab("write")}
              className={cn(
                "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                tab === "write"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <PenLine aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
              <span>{COMMUNITY_COPY.composer.tabWrite}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === "preview"}
              onClick={() => setTab("preview")}
              className={cn(
                "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                tab === "preview"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Eye aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
              <span>{COMMUNITY_COPY.composer.tabPreview}</span>
            </button>
          </div>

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

        {tab === "write" ? (
          <textarea
            id={bodyId}
            value={body}
            onChange={(e) => onBodyChange(e.target.value)}
            rows={bodyMinRows}
            placeholder={bodyPlaceholder}
            className="w-full resize-y bg-transparent px-3.5 py-3 text-sm leading-[1.85] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        ) : (
          <div className="min-h-[136px] px-3.5 py-3">
            {body.trim() ? (
              <MathText
                text={body}
                className="text-sm leading-[1.85] text-foreground"
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                {COMMUNITY_COPY.composer.previewEmpty}
              </p>
            )}
          </div>
        )}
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
              onRun={handleRunCheck}
              onReset={handleResetCode}
              errorLine={checkResult?.error?.line}
            />
          </div>

          {checkResult ? (
            isVerified ? (
              <div className="animate-step-enter flex items-center gap-2 rounded-xl border border-success-border bg-success-surface px-3 py-2.5 text-xs font-semibold text-success-foreground">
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
            ) : (
              <div className="animate-step-enter flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
                {checkResult.error ? (
                  <div className="flex items-start gap-2 rounded-lg border border-destructive-border bg-destructive-surface px-3 py-2 text-xs text-destructive-foreground">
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
                ) : null}

                {checkResult.goals.length > 0 ? (
                  <div
                    dir="ltr"
                    className="overflow-x-auto rounded-lg border border-border bg-surface-code px-3 py-2 text-left font-mono text-xs leading-6"
                  >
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

