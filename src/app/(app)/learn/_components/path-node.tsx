import { Check, Clock, FastForward, Lock } from "lucide-react";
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
  const isExam = Boolean(lesson.isExam);
  const hasBeacon = state === "current" || state === "jump-ahead";
  const pointerLabel =
    state === "jump-ahead"
      ? "میان‌بر به اینجا؟"
      : !hasCompletedAny && lesson.slug === "what-is-formal-proof"
        ? "شروع کنید"
        : "درس فعلی";

  return (
    <div dir="rtl" className="relative flex flex-col items-center">
      {hasBeacon && !isSelected ? (
        <div
          aria-hidden="true"
          className="animate-float-gentle pointer-events-none absolute -top-[40px] left-1/2 z-20 -translate-x-1/2"
        >
          <div className="relative whitespace-nowrap rounded-full border border-unit-surface-border bg-card px-3 py-1 text-[11px] font-bold text-unit-surface-ink shadow-sm">
            {pointerLabel}
            <span
              dir="ltr"
              className="absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-e border-b border-unit-surface-border bg-card"
            />
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "relative flex items-center justify-center",
          isExam ? "size-[92px]" : "size-[86px]"
        )}
      >
        {hasBeacon ? (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-[3px] border-unit-solid/30"
            />
            <span
              aria-hidden="true"
              className="animate-node-collar pointer-events-none absolute inset-0 rounded-full border-2 border-unit-solid/45"
            />
          </>
        ) : null}

        <button
          type="button"
          onClick={onSelect}
          aria-expanded={isSelected}
          aria-label={`درس ${toPersianDigits(lesson.order)}: ${lesson.title}`}
          data-node-trigger="true"
          className={cn(
            "relative z-10 flex items-center justify-center rounded-full transition-[transform,box-shadow,background-color,filter] duration-100 ease-out outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            isExam ? "size-[72px] sm:size-[76px]" : "size-16 sm:size-[70px]",
            (state === "current" || state === "jump-ahead") &&
              "node-3d-solid border border-unit-edge bg-unit-solid text-unit-on-solid hover:bg-unit-hover",
            state === "completed" &&
              "node-glossy node-3d-solid border border-unit-edge bg-unit-solid text-unit-on-solid hover:bg-unit-hover",
            state === "available" &&
              "node-3d-available border-2 border-unit-solid bg-card text-unit-solid hover:bg-unit-surface hover:text-unit-surface-ink",
            state === "locked" &&
              "node-3d-locked border border-border bg-secondary text-muted-foreground/80 hover:bg-muted",
            state === "coming-soon" &&
              "border-2 border-dashed border-input bg-card text-muted-foreground hover:border-primary/45 active:translate-y-px",
            isSelected && !hasBeacon && "ring-4 ring-ring/25"
          )}
        >
          {state === "coming-soon" ? (
            <Clock aria-hidden="true" strokeWidth={1.75} className="size-5" />
          ) : state === "jump-ahead" ? (
            <FastForward
              aria-hidden="true"
              strokeWidth={2.1}
              className="size-6 sm:size-[26px]"
            />
          ) : (
            <LessonTopicIcon
              slug={lesson.slug}
              order={lesson.order}
              isCapstone={isUnitCapstone}
              isExam={isExam}
              aria-hidden="true"
              strokeWidth={state === "current" || isExam ? 2.1 : 1.85}
              className={cn(
                isExam ? "size-[26px] sm:size-7" : "size-6 sm:size-[26px]",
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
      </div>

      <span
        className={cn(
          "pointer-events-none absolute top-full left-1/2 z-10 mt-1.5 w-max max-w-[11rem] -translate-x-1/2 rounded-md bg-background/92 px-2.5 py-0.5 text-center text-xs leading-snug font-semibold backdrop-blur-[2px]",
          state === "current" ||
            state === "completed" ||
            state === "available" ||
            state === "jump-ahead"
            ? "text-foreground"
            : "text-muted-foreground"
        )}
      >
        <BidiText text={lesson.shortTitle} />
      </span>
    </div>
  );
}
