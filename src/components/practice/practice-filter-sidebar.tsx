"use client";

import {
  CheckCircle2,
  Circle,
  Layers,
  RotateCcw,
  X,
} from "lucide-react";
import {
  DIFFICULTY_LABELS,
  PRACTICE_COPY,
  type CompletionFilter,
  type DifficultyFilter,
} from "@/data/practice";
import type { PracticeDifficulty } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const DIFFICULTY_DOTS: Readonly<Record<PracticeDifficulty, string>> = {
  easy: "bg-success",
  medium: "bg-hint",
  hard: "bg-destructive",
  expert: "bg-primary",
};

const STATUS_ICONS: Readonly<Record<CompletionFilter, typeof Layers>> = {
  all: Layers,
  pending: Circle,
  completed: CheckCircle2,
};

export interface PracticeFilterPanelProps {
  query: string;
  onClearQuery: () => void;
  difficulty: DifficultyFilter;
  onSelectDifficulty: (next: DifficultyFilter) => void;
  statusFilter: CompletionFilter;
  onSelectStatus: (next: CompletionFilter) => void;
  onClearAll: () => void;
}

export function PracticeFilterPanelContent({
  query,
  onClearQuery,
  difficulty,
  onSelectDifficulty,
  statusFilter,
  onSelectStatus,
  onClearAll,
}: PracticeFilterPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        <section className="p-3.5">
          <h2 className="mb-2 px-1 text-xs font-bold text-muted-foreground">
            {PRACTICE_COPY.bank.difficultyTitle}
          </h2>
          <div className="flex flex-col gap-0.5">
            {PRACTICE_COPY.bank.filters.map((item) => {
              const active = difficulty === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectDifficulty(item.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex min-h-[44px] items-center gap-2.5 rounded-lg px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/10 font-bold text-primary"
                      : "font-medium text-foreground hover:bg-muted"
                  )}
                >
                  {item.id === "all" ? (
                    <Layers
                      aria-hidden="true"
                      strokeWidth={1.9}
                      className={cn(
                        "size-3.5 shrink-0",
                        active ? "text-primary" : "text-muted-foreground"
                      )}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        DIFFICULTY_DOTS[item.id]
                      )}
                    />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="p-3.5">
          <h2 className="mb-2 px-1 text-xs font-bold text-muted-foreground">
            {PRACTICE_COPY.bank.statusTitle}
          </h2>
          <div className="flex flex-col gap-0.5">
            {PRACTICE_COPY.bank.statusFilters.map((item) => {
              const active = statusFilter === item.id;
              const Icon = STATUS_ICONS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectStatus(item.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/10 font-bold text-primary"
                      : "font-medium text-foreground hover:bg-muted"
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    strokeWidth={1.9}
                    className={cn(
                      "size-3.5 shrink-0",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <PracticeActiveFilters
        query={query}
        onClearQuery={onClearQuery}
        difficulty={difficulty}
        onSelectDifficulty={onSelectDifficulty}
        statusFilter={statusFilter}
        onSelectStatus={onSelectStatus}
        onClearAll={onClearAll}
      />
    </div>
  );
}

function PracticeActiveFilters({
  query,
  onClearQuery,
  difficulty,
  onSelectDifficulty,
  statusFilter,
  onSelectStatus,
  onClearAll,
}: PracticeFilterPanelProps) {
  const activeStatusLabel =
    statusFilter !== "all"
      ? (PRACTICE_COPY.bank.statusFilters.find((s) => s.id === statusFilter)
          ?.label ?? null)
      : null;

  const hasActiveFilters = Boolean(
    difficulty !== "all" || statusFilter !== "all" || query.trim()
  );

  if (!hasActiveFilters) return null;

  return (
    <section className="animate-tab-enter flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold text-foreground">
          {PRACTICE_COPY.bank.activeFiltersTitle}
        </h2>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw aria-hidden="true" strokeWidth={2} className="size-3.5" />
          <span>{PRACTICE_COPY.bank.clearFilters}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {query.trim() ? (
          <button
            type="button"
            onClick={onClearQuery}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-secondary px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
          >
            <span className="max-w-[140px] truncate">{query.trim()}</span>
            <X aria-hidden="true" strokeWidth={2} className="size-3 text-muted-foreground" />
          </button>
        ) : null}

        {difficulty !== "all" ? (
          <button
            type="button"
            onClick={() => onSelectDifficulty("all")}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-accent px-2.5 text-[11px] font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
          >
            <span>{DIFFICULTY_LABELS[difficulty]}</span>
            <X aria-hidden="true" strokeWidth={2} className="size-3" />
          </button>
        ) : null}

        {activeStatusLabel ? (
          <button
            type="button"
            onClick={() => onSelectStatus("all")}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-primary/12 px-2.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20"
          >
            <span>{activeStatusLabel}</span>
            <X aria-hidden="true" strokeWidth={2} className="size-3" />
          </button>
        ) : null}
      </div>
    </section>
  );
}

export function PracticeMobileFilters(props: PracticeFilterPanelProps) {
  const { statusFilter, onSelectStatus } = props;

  return (
    <div className="flex flex-col gap-2.5 lg:hidden">
      <div
        role="group"
        aria-label={PRACTICE_COPY.bank.statusTitle}
        className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1"
      >
        {PRACTICE_COPY.bank.statusFilters.map((item) => {
          const active = statusFilter === item.id;
          const Icon = STATUS_ICONS[item.id];
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectStatus(item.id)}
              className={cn(
                "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-1 text-[11px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2 sm:text-sm",
                active
                  ? "bg-primary font-bold text-primary-foreground shadow-xs"
                  : "font-semibold text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon
                aria-hidden="true"
                strokeWidth={1.9}
                className={cn(
                  "size-3.5 shrink-0",
                  active ? "text-primary-foreground" : "text-muted-foreground"
                )}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
      <PracticeActiveFilters {...props} />
    </div>
  );
}

export function PracticeFilterSidebar(props: PracticeFilterPanelProps) {
  return (
    <aside
      aria-label="فیلترهای تمرین‌ها"
      className="hidden lg:sticky lg:top-[84px] lg:block"
    >
      <PracticeFilterPanelContent {...props} />
    </aside>
  );
}
