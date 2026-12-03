"use client";

import { useRef } from "react";
import { toAsciiDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

const SLOT_COUNT = 6;
const SLOTS = [0, 1, 2, 3, 4, 5] as const;

export interface OtpCodeInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  ariaLabel: string;
  disabled?: boolean;
}

export function OtpCodeInput({
  value,
  onChange,
  ariaLabel,
  disabled = false,
}: OtpCodeInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  function focusSlot(index: number): void {
    const clamped = Math.max(0, Math.min(SLOT_COUNT - 1, index));
    inputRefs.current[clamped]?.focus();
  }

  function handleChange(index: number, raw: string): void {
    const digits = toAsciiDigits(raw).replace(/\D/g, "");
    const chars = Array.from({ length: SLOT_COUNT }, (_, i) => value[i] ?? "");

    if (!digits) {
      chars[index] = "";
      onChange(chars.join(""));
      return;
    }

    if (digits.length > 1) {
      for (let offset = 0; offset < digits.length && index + offset < SLOT_COUNT; offset++) {
        chars[index + offset] = digits[offset];
      }
      onChange(chars.join("").slice(0, SLOT_COUNT));
      focusSlot(Math.min(SLOT_COUNT - 1, index + digits.length));
      return;
    }

    chars[index] = digits[0];
    onChange(chars.join(""));
    if (index < SLOT_COUNT - 1) {
      focusSlot(index + 1);
    }
  }

  function handleKeyDown(
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>
  ): void {
    if (event.key === "Backspace" && !value[index] && index > 0) {
      event.preventDefault();
      const chars = Array.from({ length: SLOT_COUNT }, (_, i) => value[i] ?? "");
      chars[index - 1] = "";
      onChange(chars.join(""));
      focusSlot(index - 1);
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusSlot(index - 1);
    } else if (event.key === "ArrowRight" && index < SLOT_COUNT - 1) {
      event.preventDefault();
      focusSlot(index + 1);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>): void {
    event.preventDefault();
    const pasted = toAsciiDigits(event.clipboardData.getData("text"))
      .replace(/\D/g, "")
      .slice(0, SLOT_COUNT);
    if (!pasted) return;
    onChange(pasted);
    focusSlot(Math.min(SLOT_COUNT - 1, pasted.length));
  }

  return (
    <div
      dir="ltr"
      role="group"
      aria-label={ariaLabel}
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
    >
      {SLOTS.map((index) => {
        const digit = value[index] ?? "";
        return (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            dir="ltr"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={SLOT_COUNT}
            autoFocus={index === 0}
            disabled={disabled}
            aria-label={`رقم ${index + 1}`}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.currentTarget.select()}
            className={cn(
              "h-12 w-full min-w-0 rounded-xl border bg-background text-center font-mono text-lg font-bold text-foreground tabular-nums transition-colors outline-none focus:border-primary focus:ring-2 focus:ring-ring/40 disabled:opacity-50 sm:h-13 sm:text-xl",
              digit ? "border-primary/60 bg-accent/35" : "border-input"
            )}
          />
        );
      })}
    </div>
  );
}

