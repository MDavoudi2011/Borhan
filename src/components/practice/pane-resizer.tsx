"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface PaneResizerProps {
  orientation: "vertical" | "horizontal";
  ariaLabel: string;
  valueNow: number;
  valueMin: number;
  valueMax: number;
  onResize: (clientX: number, clientY: number) => void;
  onStep: (deltaPercent: number) => void;
  onReset: () => void;
  className?: string;
}

export function PaneResizer({
  orientation,
  ariaLabel,
  valueNow,
  valueMin,
  valueMax,
  onResize,
  onStep,
  onReset,
  className,
}: PaneResizerProps) {
  const [dragging, setDragging] = useState(false);
  const stopDragRef = useRef<(() => void) | null>(null);
  const isVertical = orientation === "vertical";

  useEffect(() => {
    return () => {
      stopDragRef.current?.();
      stopDragRef.current = null;
    };
  }, []);

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>): void {
    event.preventDefault();
    stopDragRef.current?.();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    setDragging(true);

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = isVertical ? "col-resize" : "row-resize";
    document.body.style.userSelect = "none";

    function handleMove(moveEvent: PointerEvent): void {
      onResize(moveEvent.clientX, moveEvent.clientY);
    }

    function stopDrag(): void {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleEnd);
      window.removeEventListener("pointercancel", handleEnd);
      if (target.hasPointerCapture(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
      }
      if (stopDragRef.current === stopDrag) stopDragRef.current = null;
    }

    function handleEnd(): void {
      setDragging(false);
      stopDrag();
    }

    stopDragRef.current = stopDrag;
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleEnd);
    window.addEventListener("pointercancel", handleEnd);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    if (isVertical) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onStep(2);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onStep(-2);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onReset();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      onStep(2);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      onStep(-2);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onReset();
    }
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-orientation={orientation}
      aria-valuemin={valueMin}
      aria-valuemax={valueMax}
      aria-valuenow={Math.round(valueNow)}
      onPointerDown={handlePointerDown}
      onDoubleClick={onReset}
      onKeyDown={handleKeyDown}
      className={cn(
        "group relative z-20 shrink-0 select-none touch-none bg-border outline-none focus-visible:bg-primary",
        isVertical
          ? "w-px cursor-col-resize"
          : "h-px w-full cursor-row-resize",
        className
      )}
    >
      {/* Expanded invisible hit target for effortless grabbing (VS Code sash style) */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute",
          isVertical
            ? "inset-y-0 -inset-x-[22px]"
            : "-inset-y-[22px] inset-x-0"
        )}
      />

      {/* Crisp VS Code hover/active 3px highlight sash */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute transition-opacity duration-150",
          isVertical
            ? "inset-y-0 -inset-x-[1.5px]"
            : "-inset-y-[1.5px] inset-x-0",
          dragging
            ? "bg-primary opacity-100 delay-0"
            : "bg-primary/80 opacity-0 delay-75 group-hover:opacity-100 group-focus-visible:opacity-100"
        )}
      />

      {/* Subtle centered handle pill signaling resize affordance */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-150",
          isVertical ? "h-8 w-[3px]" : "h-[3px] w-8",
          dragging
            ? "bg-primary opacity-100"
            : "bg-input-edge/70 group-hover:bg-primary group-hover:opacity-100"
        )}
      />
    </div>
  );
}
