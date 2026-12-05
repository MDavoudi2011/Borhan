"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PaginationToken = number | "ellipsis-start" | "ellipsis-end";

export function getPaginationItems(
  currentPage: number,
  totalPages: number,
  compact = false
): PaginationToken[] {
  if (totalPages <= 1) return [1];

  const safeCurrent = Math.max(1, Math.min(currentPage, totalPages));

  if (compact) {
    if (totalPages <= 4) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (safeCurrent <= 2) {
      return [1, 2, 3, "ellipsis-end", totalPages];
    }
    if (safeCurrent >= totalPages - 1) {
      return [1, "ellipsis-start", totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, "ellipsis-start", safeCurrent, "ellipsis-end", totalPages];
  }

  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (safeCurrent <= 3) {
    return [1, 2, 3, 4, "ellipsis-end", totalPages];
  }

  if (safeCurrent >= totalPages - 2) {
    return [
      1,
      "ellipsis-start",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-start",
    safeCurrent - 1,
    safeCurrent,
    safeCurrent + 1,
    "ellipsis-end",
    totalPages,
  ];
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  ariaLabel?: string;
}

function renderPageTokens(
  items: readonly PaginationToken[],
  currentPage: number,
  onPageChange: (nextPage: number) => void,
  compact: boolean
) {
  return items.map((item) => {
    if (item === "ellipsis-start" || item === "ellipsis-end") {
      return (
        <span
          key={item}
          aria-hidden="true"
          className={cn(
            "inline-flex items-center justify-center text-muted-foreground",
            compact ? "h-10 w-5" : "size-10"
          )}
        >
          <MoreHorizontal strokeWidth={2} className="size-4" />
        </span>
      );
    }

    const isActive = item === currentPage;
    return (
      <button
        key={item}
        type="button"
        onClick={() => onPageChange(item)}
        aria-label={`صفحهٔ ${toPersianDigits(item)}`}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-[color,background-color,border-color,transform] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
          compact ? "size-10" : "size-11",
          isActive
            ? "border-primary-border bg-primary font-bold text-primary-foreground shadow-[0_2px_0_0_var(--primary-border)]"
            : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent hover:text-accent-foreground active:scale-95"
        )}
      >
        {toPersianDigits(item)}
      </button>
    );
  });
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  ariaLabel = "صفحه‌بندی",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const compactItems = getPaginationItems(currentPage, totalPages, true);
  const desktopItems = getPaginationItems(currentPage, totalPages, false);
  const canGoPrev = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-nowrap items-center justify-center gap-1 pt-2 sm:gap-2"
    >
      <button
        type="button"
        disabled={!canGoPrev}
        onClick={() => canGoPrev && onPageChange(currentPage - 1)}
        aria-label="صفحهٔ قبلی"
        className="inline-flex size-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-full border border-border bg-card px-0 text-xs font-semibold text-foreground transition-colors duration-150 outline-none hover:border-primary/50 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 sm:w-auto sm:px-3.5 sm:text-sm"
      >
        <ChevronRight aria-hidden="true" strokeWidth={2} className="size-4 shrink-0" />
        <span className="hidden sm:inline">قبلی</span>
      </button>

      <div className="flex items-center gap-1 sm:hidden">
        {renderPageTokens(compactItems, currentPage, onPageChange, true)}
      </div>

      <div className="hidden items-center gap-1.5 sm:flex">
        {renderPageTokens(desktopItems, currentPage, onPageChange, false)}
      </div>

      <button
        type="button"
        disabled={!canGoNext}
        onClick={() => canGoNext && onPageChange(currentPage + 1)}
        aria-label="صفحهٔ بعدی"
        className="inline-flex size-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-full border border-border bg-card px-0 text-xs font-semibold text-foreground transition-colors duration-150 outline-none hover:border-primary/50 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 sm:w-auto sm:px-3.5 sm:text-sm"
      >
        <span className="hidden sm:inline">بعدی</span>
        <ChevronLeft aria-hidden="true" strokeWidth={2} className="size-4 shrink-0" />
      </button>
    </nav>
  );
}
