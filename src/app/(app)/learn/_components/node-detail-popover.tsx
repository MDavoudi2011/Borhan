"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Lock, RotateCcw, X } from "lucide-react";
import type {
  LessonNodeState,
  RoadmapLessonItem,
} from "@/app/(app)/learn/_components/roadmap-types";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface NodeDetailPopoverProps {
  lesson: RoadmapLessonItem;
  state: LessonNodeState;
  caretOffsetPx: number;
  topPx: number;
  onClose: () => void;
}

const STATE_STYLES: Record<
  LessonNodeState,
  {
    readonly border: string;
    readonly header: string;
    readonly caret: string;
    readonly closeBtn: string;
    readonly statusLabel: string;
  }
> = {
  current: {
    border: "border-primary/45",
    header: "bg-primary text-primary-foreground",
    caret: "border-primary/45 bg-primary",
    closeBtn: "text-primary-foreground/90 hover:bg-primary-foreground/15",
    statusLabel: "درس فعال",
  },
  completed: {
    border: "border-success-border",
    header: "border-b border-success-border bg-success-surface text-success-foreground",
    caret: "border-success-border bg-success-surface",
    closeBtn: "text-success-foreground/85 hover:bg-background/60",
    statusLabel: "تکمیل‌شده",
  },
  available: {
    border: "border-primary/40",
    header: "border-b border-accent-border bg-accent text-accent-foreground",
    caret: "border-accent-border bg-accent",
    closeBtn: "text-accent-foreground/85 hover:bg-background/60",
    statusLabel: "در دسترس",
  },
  locked: {
    border: "border-border",
    header: "border-b border-border bg-secondary text-muted-foreground",
    caret: "border-border bg-secondary",
    closeBtn: "text-muted-foreground hover:bg-background/60 hover:text-foreground",
    statusLabel: "قفل‌شده",
  },
  "coming-soon": {
    border: "border-border",
    header: "border-b border-border bg-secondary text-muted-foreground",
    caret: "border-border bg-secondary",
    closeBtn: "text-muted-foreground hover:bg-background/60 hover:text-foreground",
    statusLabel: "به‌زودی",
  },
};

export function NodeDetailPopover({
  lesson,
  state,
  caretOffsetPx,
  topPx,
  onClose,
}: NodeDetailPopoverProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const styles = STATE_STYLES[state];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [lesson.id]);

  return (
    <div
      ref={cardRef}
      dir="rtl"
      role="dialog"
      aria-label={`جزئیات درس ${toPersianDigits(lesson.order)}`}
      data-node-popover="true"
      style={{ top: `${topPx}px` }}
      className="animate-step-enter absolute left-1/2 z-20 w-[min(320px,calc(100vw-2rem))] -translate-x-1/2 scroll-mb-12"
    >
      <div
        className={cn(
          "relative rounded-2xl border-2 bg-card text-start shadow-[4px_4px_0_0_color-mix(in_srgb,var(--foreground)_12%,transparent)]",
          styles.border
        )}
      >
        <span
          aria-hidden="true"
          dir="ltr"
          style={{ left: `calc(50% + ${caretOffsetPx}px)` }}
          className={cn(
            "absolute -top-[8px] size-3.5 -translate-x-1/2 rotate-45 border-s-2 border-t-2",
            styles.caret
          )}
        />

        <div
          className={cn(
            "relative flex items-center justify-between gap-2 rounded-t-[14px] ps-4 pe-1.5 py-1 text-xs font-semibold",
            styles.header
          )}
        >
          <div className="flex items-center gap-2">
            <span>درس {toPersianDigits(lesson.order)}</span>
            <span aria-hidden="true" className="opacity-45">
              /
            </span>
            <span className="inline-flex items-center gap-1">
              {state === "completed" ? (
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5 text-success"
                />
              ) : null}
              <span>{styles.statusLabel}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات درس"
            className={cn(
              "inline-flex size-11 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              styles.closeBtn
            )}
          >
            <X aria-hidden="true" strokeWidth={1.75} className="size-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3.5 rounded-b-[14px] bg-card p-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-base leading-snug font-bold text-foreground">
              <BidiText text={lesson.title} />
            </h3>
            <p className="text-xs leading-[1.8] text-muted-foreground sm:text-sm">
              <BidiText text={lesson.summary} />
            </p>
          </div>

          {state === "current" || state === "available" ? (
            <Button
              render={<Link href={`/learn/${lesson.slug}`} />}
              nativeButton={false}
              className="w-full"
            >
              شروع درس
            </Button>
          ) : state === "completed" ? (
            <Button
              variant="success"
              render={<Link href={`/learn/${lesson.slug}`} />}
              nativeButton={false}
              className="w-full"
            >
              <RotateCcw strokeWidth={1.75} data-icon="inline-start" />
              <span>مرور دوباره</span>
            </Button>
          ) : state === "locked" ? (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Lock aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
              <span>ابتدا درس قبلی را تکمیل کنید.</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-border bg-secondary/60 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Clock aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
              <span>این فصل به‌زودی اضافه می‌شود.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
