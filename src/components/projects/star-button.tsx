"use client";

import { Star } from "lucide-react";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface StarButtonProps {
  count: number;
  starred: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  showLabel?: boolean;
  label?: string;
  ariaLabel: string;
  onClick: () => void;
}

export function StarButton({
  count,
  starred,
  disabled = false,
  size = "sm",
  showLabel = false,
  label = "ستاره",
  ariaLabel,
  onClick,
}: StarButtonProps) {
  function handleClick(e: React.MouseEvent<HTMLButtonElement>): void {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) onClick();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-pressed={starred}
      aria-label={`${ariaLabel} ${toPersianDigits(count)}`}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-semibold transition-[color,background-color,border-color,transform] duration-150 outline-none active:scale-95 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
        size === "md"
          ? "min-h-[44px] min-w-[44px] border px-3 text-xs sm:text-sm"
          : "min-h-[44px] min-w-[44px] px-2 text-xs",
        starred
          ? size === "md"
            ? "border-star-border bg-star-surface text-star-foreground"
            : "bg-star-surface text-star-foreground"
          : size === "md"
            ? "border-input bg-card text-foreground hover:border-star-border hover:bg-star-surface/50 hover:text-star-foreground"
            : "text-star hover:bg-star-surface/65"
      )}
    >
      <Star
        aria-hidden="true"
        strokeWidth={2}
        className={cn(
          size === "md" ? "size-4" : "size-3.5",
          "text-star transition-transform duration-150",
          starred && "fill-current"
        )}
      />
      {showLabel ? <span>{label}</span> : null}
      <span className="font-sans tabular-nums">{toPersianDigits(count)}</span>
    </button>
  );
}

