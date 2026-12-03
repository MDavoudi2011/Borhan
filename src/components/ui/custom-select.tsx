"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CustomSelectOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

export interface CustomSelectProps<T extends string> {
  value: T;
  options: readonly CustomSelectOption<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

export function CustomSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
}: CustomSelectProps<T>) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );

  const selectedOption =
    options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent): void {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  function openMenu(): void {
    const activeIdx = Math.max(0, options.findIndex((o) => o.value === value));
    setFocusedIndex(activeIdx);
    setOpen(true);
  }

  function selectIndex(index: number): void {
    const chosen = options[index];
    if (!chosen) return;
    onChange(chosen.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent): void {
    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setFocusedIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setFocusedIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setFocusedIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setFocusedIndex(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectIndex(focusedIndex);
    }
  }

  return (
    <div
      ref={containerRef}
      dir="rtl"
      onKeyDown={handleKeyDown}
      className={cn("relative inline-block", className)}
    >
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className="inline-flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl border border-input bg-card px-3.5 text-xs font-semibold text-foreground transition-colors outline-none hover:bg-muted/60 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 sm:text-sm"
      >
        <span className="truncate">{selectedOption?.label}</span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.85}
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className="animate-step-enter absolute inset-x-0 top-full z-50 mt-1.5 w-full min-w-full overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {options.map((opt, index) => {
            const isSelected = opt.value === value;
            const isFocused = index === focusedIndex;

            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setFocusedIndex(index)}
                onClick={() => selectIndex(index)}
                className={cn(
                  "flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                  isFocused && "bg-muted",
                  isSelected
                    ? "font-semibold text-primary"
                    : "text-foreground"
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected ? (
                  <Check
                    aria-hidden="true"
                    strokeWidth={2.25}
                    className="size-3.5 shrink-0 text-primary"
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
