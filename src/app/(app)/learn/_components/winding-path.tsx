import type * as React from "react";
import { NodeDetailPopover } from "@/app/(app)/learn/_components/node-detail-popover";
import { PathNode } from "@/app/(app)/learn/_components/path-node";
import type {
  LessonNodeState,
  RoadmapLessonItem,
} from "@/app/(app)/learn/_components/roadmap-types";

const CANVAS_WIDTH = 336;
const CENTER_X = CANVAS_WIDTH / 2;
const TOP_PAD = 96;
const ROW_STEP = 172;
const BOTTOM_PAD = 84;
const S_CURVE_OFFSETS = [0, -54, -28, 30, 56, 16] as const;

export interface WindingPathProps {
  unitIndex: number;
  unitOrder: number;
  lessons: readonly RoadmapLessonItem[];
  comingSoon: boolean;
  selectedLessonId: string | null;
  hasCompletedAny: boolean;
  prevUnitExamSlug: string | null;
  getLessonState: (
    lesson: RoadmapLessonItem,
    lessonIndex: number
  ) => LessonNodeState;
  onSelectLesson: (lessonId: string) => void;
  onClosePopover: () => void;
  activeNodeRef?: React.RefCallback<HTMLDivElement>;
}

type SegmentTone = "completed" | "unlocked" | "locked";

function resolveSegmentTone(
  from: LessonNodeState,
  to: LessonNodeState,
  comingSoon: boolean
): SegmentTone {
  if (comingSoon) return "locked";
  if (
    from === "completed" &&
    (to === "completed" || to === "current" || to === "available")
  ) {
    return "completed";
  }
  const fromOpen =
    from === "completed" || from === "available" || from === "current";
  const toOpen = to === "completed" || to === "available" || to === "current";
  if (fromOpen && toOpen) return "unlocked";
  return "locked";
}

export function WindingPath({
  unitIndex,
  unitOrder,
  lessons,
  comingSoon,
  selectedLessonId,
  hasCompletedAny,
  prevUnitExamSlug,
  getLessonState,
  onSelectLesson,
  onClosePopover,
  activeNodeRef,
}: WindingPathProps) {
  const mirror = unitIndex % 2 === 1 ? -1 : 1;

  const positions = lessons.map((lesson, index) => {
    const offsetX =
      S_CURVE_OFFSETS[index % S_CURVE_OFFSETS.length] * mirror;
    const cx = CENTER_X + offsetX;
    const cy = TOP_PAD + index * ROW_STEP;
    const state = getLessonState(lesson, index);
    return { lesson, offsetX, cx, cy, state, index };
  });

  const canvasHeight =
    lessons.length > 0
      ? TOP_PAD + (lessons.length - 1) * ROW_STEP + BOTTOM_PAD
      : TOP_PAD + BOTTOM_PAD;

  const selectedEntry =
    positions.find((entry) => entry.lesson.id === selectedLessonId) ?? null;

  return (
    <div className="relative flex w-full justify-center">
      <div
        dir="ltr"
        style={{ width: `${CANVAS_WIDTH}px`, height: `${canvasHeight}px` }}
        className="relative max-w-full"
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${CANVAS_WIDTH} ${canvasHeight}`}
          className="pointer-events-none absolute inset-0 z-0 size-full overflow-visible"
          fill="none"
        >
          {positions.slice(0, -1).map((from, index) => {
            const to = positions[index + 1];
            const midY = (from.cy + to.cy) / 2;
            const d = `M ${from.cx} ${from.cy} C ${from.cx} ${midY}, ${to.cx} ${midY}, ${to.cx} ${to.cy}`;
            const tone = resolveSegmentTone(from.state, to.state, comingSoon);

            const haloStroke =
              tone === "completed"
                ? "color-mix(in srgb, var(--unit-solid) 20%, transparent)"
                : tone === "unlocked"
                  ? "color-mix(in srgb, var(--unit-solid) 13%, transparent)"
                  : "none";

            const lineStroke =
              tone === "completed"
                ? "var(--unit-solid)"
                : tone === "unlocked"
                  ? "color-mix(in srgb, var(--unit-solid) 52%, var(--border))"
                  : "var(--border)";

            return (
              <g key={`${from.lesson.id}-${to.lesson.id}`}>
                {haloStroke !== "none" ? (
                  <path
                    d={d}
                    stroke={haloStroke}
                    strokeWidth={tone === "completed" ? 10 : 9}
                    strokeLinecap="round"
                  />
                ) : null}
                <path
                  d={d}
                  stroke={lineStroke}
                  strokeWidth={tone === "completed" ? 4 : tone === "unlocked" ? 3.5 : 3}
                  strokeLinecap="round"
                  strokeDasharray={tone === "locked" ? "6 7" : undefined}
                />
              </g>
            );
          })}
        </svg>

        {positions.map(({ lesson, cx, cy, state, index }) => (
          <div
            key={lesson.id}
            ref={state === "current" ? activeNodeRef : undefined}
            style={{ left: `${cx}px`, top: `${cy}px` }}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
          >
            <PathNode
              lesson={lesson}
              state={state}
              isSelected={selectedLessonId === lesson.id}
              isUnitCapstone={!comingSoon && index === positions.length - 1}
              hasCompletedAny={hasCompletedAny}
              onSelect={() => onSelectLesson(lesson.id)}
            />
          </div>
        ))}

        {selectedEntry ? (
          <NodeDetailPopover
            lesson={selectedEntry.lesson}
            unitOrder={unitOrder}
            jumpExamSlug={
              selectedEntry.state === "jump-ahead" ? prevUnitExamSlug : null
            }
            state={selectedEntry.state}
            caretOffsetPx={selectedEntry.offsetX}
            topPx={selectedEntry.cy + 56}
            onClose={onClosePopover}
          />
        ) : null}
      </div>
    </div>
  );
}
