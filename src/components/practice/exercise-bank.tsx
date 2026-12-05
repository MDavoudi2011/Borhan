"use client";

import { useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { ExerciseCard } from "@/components/practice/exercise-card";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  DIFFICULTY_ORDER,
  PRACTICE_COPY,
  type DifficultyFilter,
  type ExerciseSort,
} from "@/data/practice";
import type { PracticeExerciseItem } from "@/engine/practice-schema";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

export interface ExerciseBankProps {
  exercises: readonly PracticeExerciseItem[];
  completedIds: ReadonlySet<string>;
}

export function ExerciseBank({ exercises, completedIds }: ExerciseBankProps) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [sort, setSort] = useState<ExerciseSort>("newest");
  const [page, setPage] = useState(1);
  const bankTopRef = useRef<HTMLElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = exercises.filter((item) => {
      if (difficulty !== "all" && item.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.statement.toLowerCase().includes(q) ||
        item.tactics.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sort === "oldest") {
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (sort === "easiest") {
        return DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty];
      }
      if (sort === "hardest") {
        return DIFFICULTY_ORDER[b.difficulty] - DIFFICULTY_ORDER[a.difficulty];
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [exercises, query, difficulty, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const hasFilters = query.trim().length > 0 || difficulty !== "all";

  function handlePageChange(nextPage: number): void {
    setPage(nextPage);
    bankTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <section
      ref={bankTopRef}
      aria-labelledby="exercise-bank-heading"
      className="flex scroll-mt-4 flex-col gap-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="exercise-bank-heading"
          className="text-base font-bold text-foreground sm:text-lg"
        >
          {PRACTICE_COPY.bank.heading}
        </h2>
        <span className="text-xs font-medium text-muted-foreground">
          {toPersianDigits(filtered.length)} تمرین
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              strokeWidth={1.75}
              className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-4 text-muted-foreground"
            />
            <Input
              type="text"
              inputMode="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={PRACTICE_COPY.bank.searchPlaceholder}
              className="ps-10 pe-10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setPage(1);
                }}
                aria-label={PRACTICE_COPY.bank.searchClearAria}
                className="absolute inset-y-0 end-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-e-lg text-muted-foreground transition-colors hover:text-foreground"
              >
                <X aria-hidden="true" strokeWidth={1.85} className="size-4" />
              </button>
            ) : null}
          </div>

          <CustomSelect
            value={sort}
            options={PRACTICE_COPY.bank.sorts}
            onChange={(nextSort) => {
              setSort(nextSort);
              setPage(1);
            }}
            ariaLabel={PRACTICE_COPY.bank.sortAriaLabel}
            className="w-[140px] shrink-0 sm:w-44"
          />
        </div>

        <div
          role="group"
          aria-label="فیلتر سطح دشواری"
          className="grid grid-cols-5 gap-1 rounded-xl border border-border bg-secondary/70 p-1"
        >
          {PRACTICE_COPY.bank.filters.map((item) => {
            const active = difficulty === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setDifficulty(item.id);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[44px] rounded-lg px-1 text-[11px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2 sm:text-sm",
                  active
                    ? "bg-card text-primary shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-[260px]">
        {filtered.length === 0 ? (
          <div className="animate-step-enter flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-5 py-9 text-center">
            <p className="text-sm font-bold text-foreground">
              {PRACTICE_COPY.bank.emptyTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              {PRACTICE_COPY.bank.emptyDescription}
            </p>
            {hasFilters ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setDifficulty("all");
                  setPage(1);
                }}
              >
                {PRACTICE_COPY.bank.clearFilters}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div
              key={`${difficulty}-${sort}-${safePage}`}
              className="animate-step-enter flex flex-col gap-3"
            >
              {paginated.map((exercise) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  completed={completedIds.has(exercise.id)}
                />
              ))}
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              ariaLabel="صفحه‌بندی بانک تمرین‌ها"
            />
          </div>
        )}
      </div>
    </section>
  );
}
