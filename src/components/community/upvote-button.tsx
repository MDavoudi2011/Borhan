"use client";

import { ChevronUp } from "lucide-react";
import { COMMUNITY_COPY } from "@/data/community";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface UpvoteButtonProps {
  count: number;
  voted: boolean;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
}

export function UpvoteButton({
  count,
  voted,
  disabled = false,
  title,
  onClick,
}: UpvoteButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      aria-pressed={voted}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-55",
        voted
          ? "bg-primary/12 text-primary ring-1 ring-primary/30"
          : "bg-secondary/80 text-foreground hover:bg-secondary"
      )}
    >
      <ChevronUp
        aria-hidden="true"
        strokeWidth={2.3}
        className={cn("size-4 shrink-0", voted && "text-primary")}
      />
      <span className="font-bold">{toPersianDigits(count)}</span>
      <span aria-hidden="true" className="h-3.5 w-px bg-current/20" />
      <span>{COMMUNITY_COPY.detail.helpfulButton}</span>
    </button>
  );
}
