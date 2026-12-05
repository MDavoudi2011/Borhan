import Link from "next/link";
import { CheckCircle2, ChevronLeft } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { XpAmount } from "@/components/ui/xp-amount";
import { DIFFICULTY_LABELS } from "@/data/practice";
import type { PracticeExerciseItem } from "@/engine/practice-schema";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DIFFICULTY_STYLES: Record<
  PracticeDifficulty,
  { readonly bar: string; readonly badge: string }
> = {
  easy: {
    bar: "bg-success",
    badge:
      "border border-success-border/75 bg-success-surface text-success-foreground",
  },
  medium: {
    bar: "bg-hint",
    badge: "border border-hint-border/75 bg-hint-surface text-hint-foreground",
  },
  hard: {
    bar: "bg-destructive",
    badge:
      "border border-destructive-border/75 bg-destructive-surface text-destructive-foreground",
  },
  expert: {
    bar: "bg-primary",
    badge: "border border-primary-border bg-primary text-primary-foreground",
  },
};

export interface ExerciseCardProps {
  exercise: PracticeExerciseItem;
  completed: boolean;
}

export function ExerciseCard({ exercise, completed }: ExerciseCardProps) {
  const style = DIFFICULTY_STYLES[exercise.difficulty] ?? DIFFICULTY_STYLES.easy;

  return (
    <Link
      href={`/practice/${exercise.slug}`}
      className={cn(
        "group relative flex min-h-[76px] min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border bg-card ps-5 pe-4 py-3.5 transition-[color,background-color,border-color,transform] duration-150 outline-none hover:border-primary/50 hover:bg-muted/35 active:scale-[0.995] focus-visible:ring-2 focus-visible:ring-ring",
        completed ? "border-success-border/80" : "border-border"
      )}
    >
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-0 start-0 w-1.5", style.bar)}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center gap-2">
          <h3 className="truncate text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
            <BidiText text={exercise.title} />
          </h3>
          {completed ? (
            <CheckCircle2
              aria-label="تکمیل شده"
              strokeWidth={2.25}
              className="size-4 shrink-0 text-success"
            />
          ) : null}
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[11px] font-semibold",
              style.badge
            )}
          >
            {DIFFICULTY_LABELS[exercise.difficulty]}
          </span>

          <XpAmount
            amount={exercise.xpReward}
            iconClassName="text-primary"
            className="text-xs font-bold text-foreground"
          />
        </div>
      </div>

      <ChevronLeft
        aria-hidden="true"
        strokeWidth={1.85}
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5 group-hover:text-primary"
      />
    </Link>
  );
}
