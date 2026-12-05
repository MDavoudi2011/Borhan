import { Check, Clock, Lock } from "lucide-react";
import { LessonTopicIcon } from "@/app/(app)/learn/_components/lesson-icons";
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
  isUnitCapstone: boolean;
  hasCompletedAny: boolean;
  onSelect: () => void;
}

export function PathNode({
  lesson,
  state,
  isSelected,
  isUnitCapstone,
  hasCompletedAny,
  onSelect,
}: PathNodeProps) {
  const pointerLabel =
    !hasCompletedAny && lesson.slug === "what-is-formal-proof"
      ? "شروع کنید"
      : "درس فعلی";

  return (
    <div dir="rtl" className="relative flex items-center justify-center">
      {state === "current" && !isSelected ? (
        <div
          aria-hidden="true"
          className="animate-float-gentle pointer-events-none absolute -top-12 left-1/2 z-20 -translate-x-1/2"
        >
          <div className="relative whitespace-nowrap rounded-full border border-unit-surface-border bg-card px-3.5 py-1 text-xs font-bold text-unit-surface-ink shadow-sm">
            {pointerLabel}
            <span
              dir="ltr"
              className="absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-e border-b border-unit-surface-border bg-card"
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
            "border-2 border-unit-edge bg-unit-solid text-unit-on-solid shadow-[0_5px_0_0_var(--unit-edge)] ring-[7px] ring-unit-solid/20 hover:-translate-y-0.5 hover:bg-unit-hover hover:shadow-[0_7px_0_0_var(--unit-edge)] active:translate-y-[3px] active:shadow-[0_2px_0_0_var(--unit-edge)]",
          state === "completed" &&
            "border-2 border-unit-edge bg-unit-solid text-unit-on-solid shadow-[0_4px_0_0_var(--unit-edge)] hover:-translate-y-0.5 hover:bg-unit-hover hover:shadow-[0_6px_0_0_var(--unit-edge)] active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--unit-edge)]",
          state === "available" &&
            "border-2 border-unit-solid bg-card text-unit-solid shadow-[0_4px_0_0_var(--unit-surface-border)] hover:-translate-y-0.5 hover:bg-unit-surface hover:text-unit-surface-ink hover:shadow-[0_6px_0_0_var(--unit-surface-border)] active:translate-y-[3px] active:shadow-[0_1px_0_0_var(--unit-surface-border)]",
          state === "locked" &&
            "border-2 border-border bg-secondary text-muted-foreground/80 shadow-[0_3px_0_0_var(--border)] hover:border-input hover:bg-muted active:translate-y-[2px] active:shadow-[0_1px_0_0_var(--border)]",
          state === "coming-soon" &&
            "border-2 border-dashed border-input bg-card text-muted-foreground hover:border-primary/45 active:translate-y-px",
          isSelected && state !== "current" && "ring-4 ring-ring/25"
        )}
      >
        {state === "coming-soon" ? (
          <Clock aria-hidden="true" strokeWidth={1.75} className="size-5" />
        ) : (
          <LessonTopicIcon
            slug={lesson.slug}
            order={lesson.order}
            isCapstone={isUnitCapstone}
            aria-hidden="true"
            strokeWidth={state === "current" ? 2.1 : 1.85}
            className={cn(
              "size-6 sm:size-[26px]",
              state === "locked" && "opacity-75"
            )}
          />
        )}

        {state === "completed" ? (
          <span
            aria-hidden="true"
            className="absolute -top-1 -end-1 flex size-6 items-center justify-center rounded-full border-2 border-background bg-card text-unit-solid shadow-xs"
          >
            <Check strokeWidth={2.75} className="size-3.5" />
          </span>
        ) : null}

        {state === "locked" ? (
          <span
            aria-hidden="true"
            className="absolute -end-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-background bg-secondary text-muted-foreground"
          >
            <Lock strokeWidth={2} className="size-3" />
          </span>
        ) : null}
      </button>

      <span
        className={cn(
          "pointer-events-none absolute top-full left-1/2 z-10 mt-2.5 w-max max-w-[11rem] -translate-x-1/2 rounded-md bg-background/92 px-2.5 py-0.5 text-center text-xs leading-snug font-semibold backdrop-blur-[2px]",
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
