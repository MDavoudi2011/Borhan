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
          className="animate-float-gentle pointer-events-none absolute -top-[42px] left-1/2 z-20 -translate-x-1/2"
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
          "relative flex items-center justify-center pb-[7px]",
          isExam ? "h-[88px] w-[94px]" : "h-[84px] w-[88px]"
        )}
      >
        {hasBeacon ? (
          <span
            aria-hidden="true"
            className="animate-node-collar pointer-events-none absolute inset-0 rounded-[50%] border-[3.5px] border-unit-solid/45 bg-background"
          />
        ) : null}

        <button
          type="button"
          onClick={onSelect}
          aria-expanded={isSelected}
          aria-label={`درس ${toPersianDigits(lesson.order)}: ${lesson.title}`}
          data-node-trigger="true"
          className={cn(
            "relative z-10 flex items-center justify-center rounded-[50%] transition-[transform,box-shadow,background-color,filter] duration-100 ease-out outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            isExam ? "h-[64px] w-[76px]" : "h-[60px] w-[70px]",
            (state === "current" ||
              state === "jump-ahead" ||
              state === "completed") &&
              "node-3d-solid bg-unit-solid text-unit-on-solid",
            state === "available" &&
              "node-3d-available border-2 border-unit-solid bg-card text-unit-solid hover:bg-unit-surface hover:text-unit-surface-ink",
            state === "locked" &&
              "node-3d-locked bg-secondary text-muted-foreground/75 hover:bg-muted",
            state === "coming-soon" &&
              "border-2 border-dashed border-input bg-card text-muted-foreground hover:border-primary/45 active:translate-y-px",
            isSelected && !hasBeacon && "ring-4 ring-ring/25"
          )}
        >
          {state === "completed" ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[50%]"
            >
              <svg
                viewBox="0 0 70 60"
                preserveAspectRatio="none"
                className="size-full"
              >
                <path
                  d="M 11.2 35.4 C 8.4 36.8 6.8 34.5 7.2 31.4 C 8.6 18.0 20.6 7.4 37.2 6.8 C 40.6 6.7 41.8 8.9 39.5 10.8 L 11.2 35.4 Z"
                  fill="white"
                  fillOpacity="0.22"
                />
                <path
                  d="M 17.8 39.6 L 46.2 14.9 C 48.0 13.3 50.6 13.5 52.6 15.1 C 55.2 17.2 57.2 19.6 58.2 21.6 C 59.1 23.4 58.6 25.4 56.8 27.0 L 29.2 50.9 C 27.2 52.6 24.4 52.3 22.4 50.8 C 19.8 48.9 17.8 46.7 16.5 44.5 C 15.5 42.8 16.1 41.1 17.8 39.6 Z"
                  fill="white"
                  fillOpacity="0.18"
                />
              </svg>
            </span>
          ) : null}

          {state === "coming-soon" ? (
            <Clock
              aria-hidden="true"
              strokeWidth={1.75}
              className="relative z-10 size-5"
            />
          ) : state === "jump-ahead" ? (
            <FastForward
              aria-hidden="true"
              strokeWidth={2.2}
              className="relative z-10 size-6 sm:size-[26px]"
            />
          ) : (
            <LessonTopicIcon
              slug={lesson.slug}
              order={lesson.order}
              isCapstone={isUnitCapstone}
              isExam={isExam}
              aria-hidden="true"
              strokeWidth={state === "current" || isExam ? 2.1 : 1.9}
              className={cn(
                "relative z-10",
                isExam ? "size-[26px] sm:size-7" : "size-6 sm:size-[26px]",
                state === "locked" && "opacity-75"
              )}
            />
          )}

          {state === "completed" ? (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -end-0.5 z-20 flex size-6 items-center justify-center rounded-full border-2 border-background bg-card text-unit-solid shadow-xs"
            >
              <Check strokeWidth={2.75} className="size-3.5" />
            </span>
          ) : null}

          {state === "locked" ? (
            <span
              aria-hidden="true"
              className="absolute -end-0.5 -bottom-0.5 z-20 flex size-5 items-center justify-center rounded-full border-2 border-background bg-secondary text-muted-foreground"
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
