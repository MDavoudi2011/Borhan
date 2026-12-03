"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

type ThemeMode = "light" | "dark";

const listeners = new Set<() => void>();

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): ThemeMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): ThemeMode {
  return "light";
}

function toggleDocumentTheme(): void {
  const root = document.documentElement;
  const nextIsDark = !root.classList.contains("dark");
  root.classList.toggle("dark", nextIsDark);
  for (const listener of listeners) {
    listener();
  }
}

export interface ThemeToggleProps {
  iconOnly?: boolean;
}

export function ThemeToggle({ iconOnly = false }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isDark = theme === "dark";

  return (
    <Button
      type="button"
      variant={iconOnly ? "ghost" : "outline"}
      size={iconOnly ? "icon" : "default"}
      onClick={toggleDocumentTheme}
      aria-label={isDark ? "تغییر به حالت روشن" : "تغییر به حالت تیره"}
    >
      {isDark ? (
        <Sun
          strokeWidth={1.75}
          data-icon={iconOnly ? undefined : "inline-start"}
        />
      ) : (
        <Moon
          strokeWidth={1.75}
          data-icon={iconOnly ? undefined : "inline-start"}
        />
      )}
      {iconOnly ? null : <span>{isDark ? "حالت روشن" : "حالت تیره"}</span>}
    </Button>
  );
}
