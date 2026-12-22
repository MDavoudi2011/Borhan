"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Shuffle, X } from "lucide-react";
import { ExerciseCard } from "@/components/practice/exercise-card";
import {
  PracticeFilterSidebar,
  PracticeMobileFilters,
} from "@/components/practice/practice-filter-sidebar";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  DIFFICULTY_ORDER,
  PRACTICE_COPY,
  type CompletionFilter,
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
  dailyCard?: React.ReactNode;
}

export function ExerciseBank({
  exercises,
  completedIds,
  dailyCard,
}: ExerciseBankProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [statusFilter, setStatusFilter] = useState<CompletionFilter>("all");
  const [sort, setSort] = useState<ExerciseSort>("newest");
  const [page, setPage] = useState(1);
  const bankTopRef = useRef<HTMLElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = exercises.filter((item) => {
      if (difficulty !== "all" && item.difficulty !== difficulty) return false;
      const done = completedIds.has(item.id);
      if (statusFilter === "completed" && !done) return false;
      if (statusFilter === "pending" && done) return false;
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
  }, [exercises, completedIds, query, difficulty, statusFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const hasFilters =
    query.trim().length > 0 ||
    difficulty !== "all" ||
    statusFilter !== "all";

  function handleClearAll(): void {
    setQuery("");
    setDifficulty("all");
    setStatusFilter("all");
    setPage(1);
  }

  function handlePickRandom(): void {
    if (filtered.length === 0) return;
    const picked = filtered[Math.floor(Math.random() * filtered.length)];
    router.push(`/practice/${picked.slug}`);
  }

  function handlePageChange(nextPage: number): void {
    setPage(nextPage);
    bankTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
      <PracticeFilterSidebar
        query={query}
        onClearQuery={() => {
          setQuery("");
          setPage(1);
        }}
        difficulty={difficulty}
        onSelectDifficulty={(next) => {
          setDifficulty(next);
          setPage(1);
        }}
        statusFilter={statusFilter}
        onSelectStatus={(next) => {
          setStatusFilter(next);
          setPage(1);
        }}
        onClearAll={handleClearAll}
      />

      <div className="flex min-w-0 flex-col gap-5">
        {dailyCard}

        <section
          ref={bankTopRef}
          aria-labelledby="exercise-bank-heading"
          className="flex scroll-mt-20 flex-col gap-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="exercise-bank-heading"
              className="text-base font-bold text-foreground sm:text-lg"
            >
              {PRACTICE_COPY.bank.heading}
            </h2>
            <span className="text-xs font-semibold text-muted-foreground">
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
                  aria-label={PRACTICE_COPY.bank.searchPlaceholder}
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
                className="w-[136px] shrink-0 sm:w-44"
              />

              <Button
                type="button"
                disabled={filtered.length === 0}
                onClick={handlePickRandom}
                aria-label={PRACTICE_COPY.bank.pickRandomAria}
                className="shrink-0 px-3 lg:px-4"
              >
                <Shuffle
                  aria-hidden="true"
                  strokeWidth={2}
                  data-icon="inline-start"
                />
                <span className="hidden sm:inline">
                  {PRACTICE_COPY.bank.pickRandomCta}
                </span>
              </Button>
            </div>

            <div
              role="group"
              aria-label="فیلتر سطح دشواری"
              className="grid grid-cols-5 gap-1 rounded-xl border border-border bg-card p-1 lg:hidden"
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
                      "min-h-[44px] rounded-lg px-1 text-[11px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2 sm:text-sm",
                      active
                        ? "bg-primary font-bold text-primary-foreground shadow-xs"
                        : "font-semibold text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <PracticeMobileFilters
              query={query}
              onClearQuery={() => {
                setQuery("");
                setPage(1);
              }}
              difficulty={difficulty}
              onSelectDifficulty={(next) => {
                setDifficulty(next);
                setPage(1);
              }}
              statusFilter={statusFilter}
              onSelectStatus={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              onClearAll={handleClearAll}
            />
          </div>

          <div className="min-h-[260px]">
            {filtered.length === 0 ? (
              <div className="animate-tab-enter flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-5 py-9 text-center">
                <p className="text-sm font-bold text-foreground">
                  {PRACTICE_COPY.bank.emptyTitle}
                </p>
                {hasFilters ? (
                  <Button variant="outline" size="sm" onClick={handleClearAll}>
                    {PRACTICE_COPY.bank.clearFilters}
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div
                  key={`${difficulty}-${statusFilter}-${sort}-${safePage}`}
                  className="animate-tab-enter flex flex-col gap-3"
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
      </div>
    </div>
  );
}
