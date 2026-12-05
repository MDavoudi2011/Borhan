import * as React from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type TacticChipFeedback = "idle" | "correct" | "incorrect";

export interface TacticChipProps
  extends Omit<React.ComponentProps<"button">, "children"> {
  tactic: string;
  selected?: boolean;
  feedback?: TacticChipFeedback;
}

function TacticChip({
  tactic,
  selected = false,
  feedback = "idle",
  disabled = false,
  type = "button",
  className,
  ...props
}: TacticChipProps) {
  const visualState = disabled
    ? "disabled"
    : selected && feedback === "correct"
      ? "correct"
      : selected && feedback === "incorrect"
        ? "incorrect"
        : selected
          ? "selected"
          : "default";

  return (
    <button
      type={type}
      dir="ltr"
      disabled={disabled}
      aria-pressed={selected}
      data-slot="tactic-chip"
      data-state={visualState}
      className={cn(
        "inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-lg border px-3 py-2 font-mono text-[13px] leading-snug font-medium transition-[color,background-color,border-color,transform,box-shadow] duration-150 outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 sm:gap-2.5 sm:px-3.5 sm:text-sm",
        visualState === "disabled" &&
          "pointer-events-none cursor-not-allowed border-border bg-muted text-muted-foreground opacity-55",
        visualState === "correct" &&
          "border-success bg-success-surface text-success-foreground shadow-[2px_2px_0_0_var(--success-edge)]",
        visualState === "incorrect" &&
          "border-destructive bg-destructive-surface text-destructive-foreground shadow-[2px_2px_0_0_var(--destructive-edge)]",
        visualState === "selected" &&
          "border-primary bg-accent text-accent-foreground shadow-[2px_2px_0_0_var(--primary-border)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        visualState === "default" &&
          "border-input bg-card text-foreground shadow-[2px_2px_0_0_var(--input-edge)] hover:border-primary/65 hover:bg-accent/45 hover:shadow-[2px_2px_0_0_var(--primary-border)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
          visualState === "correct" &&
            "border-success bg-success text-success-on-solid",
          visualState === "incorrect" &&
            "border-destructive bg-destructive text-primary-foreground",
          visualState === "selected" &&
            "border-primary bg-primary text-primary-foreground",
          (visualState === "default" || visualState === "disabled") &&
            "border-input bg-transparent"
        )}
      >
        {visualState === "correct" || visualState === "selected" ? (
          <Check strokeWidth={2.5} className="size-2.5" />
        ) : visualState === "incorrect" ? (
          <X strokeWidth={2.5} className="size-2.5" />
        ) : null}
      </span>
      <span className="min-w-0 break-words whitespace-normal text-left">{tactic}</span>
    </button>
  );
}

export { TacticChip };
