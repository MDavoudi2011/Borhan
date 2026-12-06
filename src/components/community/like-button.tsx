"use client";

import type { MouseEvent } from "react";
import { Heart } from "lucide-react";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface LikeButtonProps {
  count: number;
  liked: boolean;
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
  size?: "sm" | "md";
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
}

export function LikeButton({
  count,
  liked,
  disabled = false,
  title,
  ariaLabel,
  size = "md",
  onClick,
}: LikeButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={liked}
      onClick={onClick}
      className={cn(
        "inline-flex items-center font-semibold transition-[background-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
        size === "sm"
          ? "min-h-[36px] gap-1.5 rounded-lg px-2.5 text-xs"
          : "min-h-[44px] gap-2 rounded-xl px-3.5 text-xs sm:text-[13px]",
        liked
          ? "bg-like-surface text-like ring-1 ring-like-border/75"
          : "text-like/85 hover:bg-like-surface/65 hover:text-like"
      )}
    >
      <Heart
        aria-hidden="true"
        strokeWidth={2}
        className={cn(
          "shrink-0 transition-transform duration-150",
          size === "sm" ? "size-4" : "size-[18px]",
          liked && "fill-current"
        )}
      />
      <span className="font-bold">{toPersianDigits(count)}</span>
    </button>
  );
}

