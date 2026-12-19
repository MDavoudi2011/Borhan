"use client";

import { Award, Flame, Zap } from "lucide-react";
import { LEADERBOARD_COPY, LEADERBOARD_TABS } from "@/data/leaderboard";
import type { LeaderboardCategory } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const TAB_ICONS: Readonly<Record<LeaderboardCategory, typeof Zap>> = {
  xp: Zap,
  streak: Flame,
  community: Award,
};

export interface LeaderboardTabsProps {
  value: LeaderboardCategory;
  onChange: (next: LeaderboardCategory) => void;
}

export function LeaderboardSidebarTabs({ value, onChange }: LeaderboardTabsProps) {
  return (
    <div
      role="tablist"
      aria-orientation="vertical"
      aria-label={LEADERBOARD_COPY.categoriesTitle}
      className="hidden flex-col gap-1 rounded-2xl border border-border bg-card p-2 lg:flex"
    >
      {LEADERBOARD_TABS.map((tab) => {
        const active = value === tab.id;
        const Icon = TAB_ICONS[tab.id];
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex min-h-[44px] items-center gap-2.5 rounded-xl px-3.5 text-start text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-primary/10 font-bold text-primary"
                : "font-medium text-foreground hover:bg-muted"
            )}
          >
            <Icon
              aria-hidden="true"
              strokeWidth={active ? 2.2 : 1.85}
              className={cn(
                "size-4 shrink-0",
                active
                  ? "text-primary"
                  : tab.id === "streak"
                    ? "text-hint"
                    : "text-muted-foreground"
              )}
            />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function LeaderboardMobileTabs({ value, onChange }: LeaderboardTabsProps) {
  return (
    <div
      role="tablist"
      aria-label={LEADERBOARD_COPY.categoriesTitle}
      className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1 lg:hidden"
    >
      {LEADERBOARD_TABS.map((tab) => {
        const active = value === tab.id;
        const Icon = TAB_ICONS[tab.id];
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-xs transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-primary font-bold text-primary-foreground shadow-xs"
                : "font-semibold text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon
              aria-hidden="true"
              strokeWidth={active ? 2.15 : 1.85}
              className="size-3.5 shrink-0"
            />
            <span className="truncate">{tab.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
