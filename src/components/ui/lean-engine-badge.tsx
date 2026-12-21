import { PRACTICE_COPY } from "@/data/practice";
import type { LeanEngineSource } from "@/lib/lean/types";
import { cn } from "@/lib/utils";

export interface LeanEngineBadgeProps {
  engine?: LeanEngineSource;
  className?: string;
}

export function LeanEngineBadge({ engine, className }: LeanEngineBadgeProps) {
  if (!engine) return null;

  const isKernel = engine === "lean4-kernel";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 font-sans text-[11px] font-medium text-muted-foreground",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          isKernel ? "bg-success" : "bg-muted-foreground/60"
        )}
      />
      {isKernel ? (
        <span>
          {PRACTICE_COPY.workspace.engineKernelLabel}{" "}
          <span dir="ltr" className="inline-block">
            Lean 4
          </span>
        </span>
      ) : (
        <span>{PRACTICE_COPY.workspace.engineFallbackLabel}</span>
      )}
    </span>
  );
}
