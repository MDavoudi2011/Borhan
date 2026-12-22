"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import { cn } from "@/lib/utils";

export interface ModalDialogProps {
  open: boolean;
  title: string;
  size?: "md" | "lg";
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalDialog({
  open,
  title,
  size = "md",
  onClose,
  children,
}: ModalDialogProps) {
  const titleId = useId();
  const dialogRef = useDialogFocus(open, onClose);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end justify-center p-0 outline-none sm:items-center sm:p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="animate-in fade-in fixed inset-0 bg-backdrop backdrop-blur-sm duration-150"
      />

      <div
        className={cn(
          "animate-step-enter relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-lg sm:rounded-2xl",
          size === "lg" ? "sm:max-w-2xl" : "sm:max-w-md"
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <h2 id={titleId} className="text-base font-bold text-foreground">
            {title}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="بستن"
          >
            <X strokeWidth={1.75} className="size-4" />
          </Button>
        </div>

        <div className="overflow-y-auto px-5 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
