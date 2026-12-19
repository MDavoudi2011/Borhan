"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, Flame, Lock, Zap } from "lucide-react";
import type { RoadmapUnitItem } from "@/app/(app)/learn/_components/roadmap-types";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface RoadmapSidebarUnitItem {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly comingSoon: boolean;
  readonly masteredCount: number;
  readonly totalCount: number;
  readonly active: boolean;
  readonly locked: boolean;
}

export interface RoadmapSidebarProps {
  completedCount: number;
  totalPlayableCount: number;
  streak: number;
  xp: number;
  activeLessonSlug: string | null;
  units: readonly RoadmapSidebarUnitItem[];
  onJumpToUnit: (unitId: string) => void;
}

export function RoadmapSidebar({
  completedCount,
  totalPlayableCount,
  streak,
  xp,
  activeLessonSlug,
  units,
  onJumpToUnit,
}: RoadmapSidebarProps) {
  const pct =
    totalPlayableCount > 0
      ? Math.min(100, Math.round((completedCount / totalPlayableCount) * 100))
      : 0;

  return (
    <aside
      aria-label="پیشرفت و فهرست فصل‌ها"
      className="hidden lg:sticky lg:top-[84px] lg:flex lg:flex-col lg:gap-4"
    >
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-foreground">
            پیشرفت مسیر یادگیری
          </h2>
          <span className="text-sm font-bold text-primary">
            {toPersianDigits(`${completedCount}/${totalPlayableCount}`)}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="h-2.5 w-full overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex items-center justify-between rounded-xl bg-secondary/55 px-3.5 py-2.5 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Flame aria-hidden="true" strokeWidth={2} className="size-4 text-hint" />
              <span>استمرار</span>
            </span>
            <span className="font-bold text-foreground">
              {toPersianDigits(streak)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-secondary/55 px-3.5 py-2.5 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Zap aria-hidden="true" strokeWidth={2} className="size-4 text-primary" />
              <span>امتیاز</span>
            </span>
            <span className="font-bold text-foreground">
              {toPersianDigits(xp)}
            </span>
          </div>
        </div>

        {activeLessonSlug ? (
          <Button
            render={<Link href={`/learn/${activeLessonSlug}`} />}
            nativeButton={false}
            size="sm"
            className="min-h-[44px] w-full text-sm font-bold"
          >
            <span>ادامهٔ درس فعلی</span>
            <ArrowLeft aria-hidden="true" strokeWidth={2} data-icon="inline-end" />
          </Button>
        ) : null}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="mb-3 px-1 text-sm font-bold text-foreground">
          فهرست فصل‌ها
        </h2>
        <nav aria-label="پرش به فصل" className="flex flex-col gap-1">
          {units.map((u) => {
            const done = u.totalCount > 0 && u.masteredCount >= u.totalCount;
            return (
              <button
                key={u.id}
                type="button"
                disabled={u.comingSoon}
                onClick={() => onJumpToUnit(u.id)}
                className={cn(
                  "flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-start text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                  u.active
                    ? "bg-primary/10 font-bold text-primary"
                    : "font-medium text-foreground hover:bg-muted"
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                      done
                        ? "bg-success-surface text-success"
                        : u.active
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground"
                    )}
                  >
                    {toPersianDigits(u.order + 1)}
                  </span>
                  <span className="truncate">{u.title}</span>
                </span>

                {done ? (
                  <CheckCircle2
                    aria-hidden="true"
                    strokeWidth={2.2}
                    className="size-4 shrink-0 text-success"
                  />
                ) : u.locked || u.comingSoon ? (
                  <Lock
                    aria-hidden="true"
                    strokeWidth={1.9}
                    className="size-4 shrink-0 text-muted-foreground/70"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>
      </section>
    </aside>
  );
}

export type { RoadmapUnitItem };
