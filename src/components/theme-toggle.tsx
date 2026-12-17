"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "borhan_theme";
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

export function setDocumentTheme(mode: ThemeMode, persist = true): void {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors safely.
    }
  }
  for (const listener of listeners) {
    listener();
  }
}

export function toggleDocumentTheme(): void {
  const isCurrentlyDark = document.documentElement.classList.contains("dark");
  setDocumentTheme(isCurrentlyDark ? "light" : "dark");
}

export function ThemeInitializer() {
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setDocumentTheme(saved, false);
      }
    } catch {
      // Ignore storage errors safely.
    }

    function handleStorage(event: StorageEvent): void {
      if (event.key !== THEME_STORAGE_KEY) return;
      if (event.newValue === "dark" || event.newValue === "light") {
        setDocumentTheme(event.newValue, false);
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return null;
}

export function useThemeMode() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    theme,
    isDark: theme === "dark",
    setTheme: setDocumentTheme,
    toggleTheme: toggleDocumentTheme,
  };
}

export interface ThemeToggleProps {
  iconOnly?: boolean;
}

export function ThemeToggle({ iconOnly = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useThemeMode();

  return (
    <Button
      type="button"
      variant={iconOnly ? "ghost" : "outline"}
      size={iconOnly ? "icon" : "default"}
      onClick={toggleTheme}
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
