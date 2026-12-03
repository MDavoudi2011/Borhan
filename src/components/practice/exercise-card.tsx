import Link from "next/link";
import { CheckCircle2, ChevronLeft, Zap } from "lucide-react";
import { FormattedText } from "@/components/ui/formatted-text";
import { DIFFICULTY_LABELS } from "@/data/practice";
import type { PracticeExerciseItem } from "@/engine/practice-schema";
import { toPersianDigits } from "@/lib/format";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DIFFICULTY_STYLES: Record<
  PracticeDifficulty,
  { readonly bar: string; readonly badge: string }
> = {
  easy: {
    bar: "bg-success",
    badge: "bg-success-surface text-success-foreground",
  },
  medium: {
    bar: "bg-hint",
    badge: "bg-hint-surface text-hint-foreground",
  },
  hard: {
    bar: "bg-destructive",
    badge: "bg-destructive-surface text-destructive-foreground",
  },
};

export interface ExerciseCardProps {
  exercise: PracticeExerciseItem;
  completed: boolean;
}

export function ExerciseCard({ exercise, completed }: ExerciseCardProps) {
  const style = DIFFICULTY_STYLES[exercise.difficulty];

  return (
    <Link
      href={`/practice/${exercise.slug}`}
      className={cn(
        "group relative flex min-w-0 items-center gap-3.5 overflow-hidden rounded-2xl border bg-card ps-4 pe-3.5 py-4 transition-colors outline-none hover:border-primary/45 focus-visible:ring-2 focus-visible:ring-ring sm:ps-5 sm:pe-4",
        completed ? "border-success-border/75" : "border-border"
      )}
    >
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-3 start-0 w-1 rounded-e-full", style.bar)}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
            {exercise.title}
          </h3>
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[11px] font-semibold",
              style.badge
            )}
          >
            {DIFFICULTY_LABELS[exercise.difficulty]}
          </span>
        </div>

        <p className="line-clamp-2 text-xs leading-[1.8] text-muted-foreground sm:text-sm">
          <FormattedText text={exercise.summary} />
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground tabular-nums sm:text-sm">
          <Zap aria-hidden="true" strokeWidth={2} className="size-3.5 text-primary" />
          <span>+{toPersianDigits(exercise.xpReward)}</span>
        </span>

        {completed ? (
          <span
            aria-label="تکمیل شده"
            className="flex size-6 items-center justify-center rounded-full bg-success-surface text-success"
          >
            <CheckCircle2 aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
          </span>
        ) : (
          <ChevronLeft
            aria-hidden="true"
            strokeWidth={1.75}
            className="size-4 text-muted-foreground transition-transform group-hover:-translate-x-0.5 group-hover:text-primary"
          />
        )}
      </div>
    </Link>
  );
}
