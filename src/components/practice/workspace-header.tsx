import Link from "next/link";
import { Play, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRACTICE_COPY } from "@/data/practice";

export interface WorkspaceHeaderProps {
  onReset: () => void;
  onRun: () => void;
}

export function WorkspaceHeader({ onReset, onRun }: WorkspaceHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-5">
      <Button
        variant="ghost"
        size="icon"
        render={<Link href="/practice" />}
        nativeButton={false}
        aria-label={PRACTICE_COPY.workspace.backAriaLabel}
      >
        <X strokeWidth={1.75} />
      </Button>

      <div className="flex shrink-0 items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          title={PRACTICE_COPY.workspace.resetLabel}
          aria-label={PRACTICE_COPY.workspace.resetLabel}
          className="px-3 sm:px-3.5"
        >
          <RotateCcw aria-hidden="true" strokeWidth={1.75} />
          <span className="hidden sm:inline">
            {PRACTICE_COPY.workspace.resetLabel}
          </span>
        </Button>

        <Button type="button" onClick={onRun} className="px-4">
          <Play aria-hidden="true" strokeWidth={2} className="size-3.5" />
          <span>{PRACTICE_COPY.workspace.runLabel}</span>
        </Button>
      </div>
    </header>
  );
}
