"use client";

import { AlertCircle, CheckCircle2, Clock, Terminal } from "lucide-react";
import { LeanEngineBadge } from "@/components/ui/lean-engine-badge";
import { PROJECTS_COPY } from "@/data/projects";
import { toPersianDigits } from "@/lib/format";
import type {
  MappedProjectDiagnostic,
  ProjectVerificationResponse,
} from "@/lib/projects/types";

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

export interface ProjectOutputPanelProps {
  result: ProjectVerificationResponse | null;
  errorMessage: string | null;
  onJumpToDiagnostic: (diag: MappedProjectDiagnostic) => void;
}

export function ProjectOutputPanel({
  result,
  errorMessage,
  onJumpToDiagnostic,
}: ProjectOutputPanelProps) {
  const isAccomplished = Boolean(result?.ok && result.accomplished);

  return (
    <section
      aria-label={PROJECTS_COPY.workspace.outputTitle}
      className="flex min-h-[160px] flex-col overflow-hidden bg-card"
    >
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Terminal
            aria-hidden="true"
            strokeWidth={1.85}
            className="size-3.5 text-primary"
          />
          <span>{PROJECTS_COPY.workspace.outputTitle}</span>
        </span>
        {result ? <LeanEngineBadge engine={result.engine} /> : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2.5 text-xs leading-[1.75] text-destructive-foreground"
          >
            <AlertCircle
              aria-hidden="true"
              strokeWidth={2}
              className="mt-0.5 size-4 shrink-0 text-destructive"
            />
            <span>{errorMessage}</span>
          </div>
        ) : !result ? (
          <p className="text-xs leading-[1.85] text-muted-foreground">
            {PROJECTS_COPY.workspace.outputReady}
          </p>
        ) : isAccomplished ? (
          <div className="animate-step-enter flex items-center gap-2 rounded-xl border border-success-border bg-success-surface px-3.5 py-2.5 text-xs font-bold text-success-foreground sm:text-sm">
            <CheckCircle2
              aria-hidden="true"
              strokeWidth={2.2}
              className="size-4 shrink-0 text-success"
            />
            <span>{PROJECTS_COPY.workspace.outputSuccess}</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {result.warmingUp && result.error ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-hint-border bg-hint-surface px-3 py-2.5 text-xs leading-[1.75] text-hint-foreground"
              >
                <Clock
                  aria-hidden="true"
                  strokeWidth={2}
                  className="mt-0.5 size-4 shrink-0 text-hint"
                />
                <span>{result.error.message}</span>
              </div>
            ) : result.diagnostics.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {result.diagnostics.map((diag, idx) => (
                  <button
                    key={`${diag.fileId}-${diag.bundledLine}-${idx}`}
                    type="button"
                    onClick={() => onJumpToDiagnostic(diag)}
                    className="flex w-full items-start gap-2 rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2 text-start text-xs leading-[1.7] text-destructive-foreground transition-opacity hover:opacity-90"
                  >
                    <AlertCircle
                      aria-hidden="true"
                      strokeWidth={2}
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="inline-flex flex-wrap items-center gap-1.5 font-bold">
                        <span dir="ltr" className="font-mono text-[11px]">
                          {diag.fileName}
                        </span>
                        <span>خط {toPersianDigits(diag.localLine)}</span>
                      </span>
                      <span>{diag.message}</span>
                    </span>
                  </button>
                ))}
              </div>
            ) : result.error ? (
              <button
                type="button"
                onClick={() => onJumpToDiagnostic(result.error!)}
                className="flex w-full items-start gap-2 rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2 text-start text-xs leading-[1.7] text-destructive-foreground"
              >
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={2}
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="inline-flex flex-wrap items-center gap-1.5 font-bold">
                    <span dir="ltr" className="font-mono text-[11px]">
                      {result.error.fileName}
                    </span>
                    <span>خط {toPersianDigits(result.error.localLine)}</span>
                  </span>
                  <span>{result.error.message}</span>
                </span>
              </button>
            ) : null}

            {result.goals.map((goal, idx) => (
              <div
                key={idx}
                dir="ltr"
                className="overflow-x-auto rounded-xl border border-border bg-surface-code px-3 py-2 text-left font-mono text-xs leading-6"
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
        )}
      </div>
    </section>
  );
}
