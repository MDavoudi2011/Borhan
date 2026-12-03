"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeMode } from "@/components/theme-toggle";
import { PROFILE_COPY } from "@/data/profile";
import { cn } from "@/lib/utils";

export function ThemeSegmentedControl() {
  const { isDark, setTheme } = useThemeMode();

  return (
    <div
      role="group"
      aria-label={PROFILE_COPY.settings.appearanceRow}
      className="inline-grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/70 p-1"
    >
      <button
        type="button"
        aria-pressed={!isDark}
        onClick={() => setTheme("light")}
        className={cn(
          "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          !isDark
            ? "bg-card text-primary shadow-xs"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Sun aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
        <span>{PROFILE_COPY.settings.lightMode}</span>
      </button>

      <button
        type="button"
        aria-pressed={isDark}
        onClick={() => setTheme("dark")}
        className={cn(
          "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isDark
            ? "bg-card text-primary shadow-xs"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Moon aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
        <span>{PROFILE_COPY.settings.darkMode}</span>
      </button>
    </div>
  );
}

