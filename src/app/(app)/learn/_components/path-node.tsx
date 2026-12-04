import { BookOpen, Check, Clock, Lock, Play } from "lucide-react";
import type {
  LessonNodeState,
  RoadmapLessonItem,
} from "@/app/(app)/learn/_components/roadmap-types";
import { BidiText } from "@/components/ui/bidi-text";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface PathNodeProps {
  lesson: RoadmapLessonItem;
  state: LessonNodeState;
  isSelected: boolean;
  hasCompletedAny: boolean;
  onSelect: () => void;
}

export function PathNode({
  lesson,
  state,
  isSelected,
  hasCompletedAny,
  onSelect,
}: PathNodeProps) {
  const pointerLabel = hasCompletedAny ? "درس بعدی" : "شروع کنید";

  return (
    <div dir="rtl" className="relative flex items-center justify-center">
      {state === "current" && !isSelected ? (
        <div
          aria-hidden="true"
          className="animate-float-gentle pointer-events-none absolute -top-12 left-1/2 z-10 -translate-x-1/2"
        >
          <div className="relative whitespace-nowrap rounded-lg border border-primary/45 bg-card px-3 py-1 text-xs font-bold text-primary">
            {pointerLabel}
            <span
              dir="ltr"
              className="absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-e border-b border-primary/45 bg-card"
            />
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onSelect}
        aria-expanded={isSelected}
        aria-label={`درس ${toPersianDigits(lesson.order)}: ${lesson.title}`}
        data-node-trigger="true"
        className={cn(
          "relative z-10 flex size-16 items-center justify-center rounded-full transition-[color,background-color,border-color,transform,box-shadow] duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:size-[72px]",
          state === "current" &&
            "border-2 border-primary-border bg-primary text-primary-foreground shadow-[3px_3px_0_0_var(--primary-border)] ring-[6px] ring-accent hover:bg-primary-hover active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--primary-border)]",
          state === "completed" &&
            "border-2 border-success-edge bg-success text-success-on-solid shadow-[3px_3px_0_0_var(--success-edge)] hover:bg-success-hover active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--success-edge)]",
          state === "available" &&
            "border-2 border-primary/55 bg-card text-primary shadow-[3px_3px_0_0_var(--accent-border)] hover:border-primary hover:bg-accent/45 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--accent-border)]",
          state === "locked" &&
            "border-2 border-input bg-secondary text-muted-foreground shadow-[3px_3px_0_0_var(--input-edge)] hover:border-input-edge active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--input-edge)]",
          state === "coming-soon" &&
            "border-2 border-dashed border-input bg-card text-muted-foreground hover:border-primary/45 active:translate-y-px",
          isSelected && state !== "current" && "ring-4 ring-ring/25"
        )}
      >
        {state === "completed" ? (
          <Check aria-hidden="true" strokeWidth={2.5} className="size-7" />
        ) : state === "current" ? (
          <Play
            aria-hidden="true"
            strokeWidth={2}
            className="size-6 translate-x-px fill-current"
          />
        ) : state === "available" ? (
          <BookOpen aria-hidden="true" strokeWidth={1.85} className="size-5" />
        ) : state === "locked" ? (
          <Lock aria-hidden="true" strokeWidth={1.75} className="size-5" />
        ) : (
          <Clock aria-hidden="true" strokeWidth={1.75} className="size-5" />
        )}
      </button>

      <span
        className={cn(
          "pointer-events-none absolute top-full left-1/2 z-10 mt-2.5 w-max max-w-[10.5rem] -translate-x-1/2 rounded-md bg-background/95 px-2.5 py-0.5 text-center text-xs leading-snug font-semibold",
          state === "current" || state === "completed" || state === "available"
            ? "text-foreground"
            : "text-muted-foreground"
        )}
      >
        <BidiText text={lesson.shortTitle} />
      </span>
    </div>
  );
}
