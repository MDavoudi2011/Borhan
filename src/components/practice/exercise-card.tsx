import Link from "next/link";
import { CheckCircle2, Zap } from "lucide-react";
import { FormattedText } from "@/components/ui/formatted-text";
import { DIFFICULTY_LABELS } from "@/data/practice";
import type { PracticeExerciseItem } from "@/engine/practice-schema";
import { toPersianDigits } from "@/lib/format";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DIFFICULTY_STYLES: Record<PracticeDifficulty, string> = {
  easy: "bg-success-surface text-success-foreground",
  medium: "bg-hint-surface text-hint-foreground",
  hard: "bg-destructive-surface text-destructive-foreground",
};

export interface ExerciseCardProps {
  exercise: PracticeExerciseItem;
  completed: boolean;
}

export function ExerciseCard({ exercise, completed }: ExerciseCardProps) {
  return (
    <Link
      href={`/practice/${exercise.slug}`}
      className={cn(
        "group flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4 transition-colors outline-none hover:border-primary/45 focus-visible:ring-2 focus-visible:ring-ring sm:p-5",
        completed ? "border-success-border/75" : "border-border"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
            {exercise.title}
          </h3>
          <p className="text-xs leading-[1.8] text-muted-foreground sm:text-sm">
            <FormattedText text={exercise.summary} />
          </p>
        </div>

        {completed ? (
          <span
            aria-label="تکمیل شده"
            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-success-surface text-success"
          >
            <CheckCircle2 aria-hidden="true" strokeWidth={2.25} className="size-4" />
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <span
          className={cn(
            "rounded-md px-2 py-0.5 text-[11px] font-semibold",
            DIFFICULTY_STYLES[exercise.difficulty]
          )}
        >
          {DIFFICULTY_LABELS[exercise.difficulty]}
        </span>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground tabular-nums">
          <Zap aria-hidden="true" strokeWidth={2} className="size-3.5 text-primary" />
          <span>+{toPersianDigits(exercise.xpReward)}</span>
        </span>
      </div>
    </Link>
  );
}
