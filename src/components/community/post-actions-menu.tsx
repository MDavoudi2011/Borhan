"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Lock,
  MoreHorizontal,
  Pencil,
  Pin,
  Trash2,
  Unlock,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { COMMUNITY_COPY } from "@/data/community";

export interface PostActionsMenuProps {
  canModify: boolean;
  isAdmin?: boolean;
  isPinned?: boolean;
  isClosed?: boolean;
  adminBusy?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onTogglePin?: () => void;
  onToggleClose?: () => void;
}

export function PostActionsMenu({
  canModify,
  isAdmin = false,
  isPinned = false,
  isClosed = false,
  adminBusy = false,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleClose,
}: PostActionsMenuProps) {
  const pathname = usePathname();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const open = openMenuPath === pathname;

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") setOpenMenuPath(null);
    }

    function handlePointerDown(event: PointerEvent): void {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenMenuPath(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  if (!canModify && !isAdmin) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={COMMUNITY_COPY.detail.moreActionsLabel}
        onClick={() => setOpenMenuPath((prev) => (prev === pathname ? null : pathname))}
        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MoreHorizontal aria-hidden="true" strokeWidth={2} className="size-4" />
      </button>

      {open ? (
        <div
          role="menu"
          dir="rtl"
          className="animate-step-enter absolute end-0 top-full z-40 mt-1.5 w-44 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
        >
          {isAdmin && onTogglePin && onToggleClose ? (
            <>
              <button
                type="button"
                role="menuitem"
                disabled={adminBusy}
                onClick={() => {
                  setOpenMenuPath(null);
                  onTogglePin();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                <Pin
                  aria-hidden="true"
                  strokeWidth={1.85}
                  className="size-3.5 text-muted-foreground"
                />
                <span>
                  {isPinned
                    ? COMMUNITY_COPY.detail.unpinLabel
                    : COMMUNITY_COPY.detail.pinLabel}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={adminBusy}
                onClick={() => {
                  setOpenMenuPath(null);
                  onToggleClose();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                {isClosed ? (
                  <Unlock
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5 text-muted-foreground"
                  />
                ) : (
                  <Lock
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5 text-muted-foreground"
                  />
                )}
                <span>
                  {isClosed
                    ? COMMUNITY_COPY.detail.reopenLabel
                    : COMMUNITY_COPY.detail.closeLabel}
                </span>
              </button>
              <Separator className="my-1" />
            </>
          ) : null}

          {canModify && onEdit ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuPath(null);
                onEdit();
              }}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Pencil
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 text-muted-foreground"
              />
              <span>{COMMUNITY_COPY.detail.editLabel}</span>
            </button>
          ) : null}

          {canModify && onDelete ? (
            <>
              <Separator className="my-1" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenuPath(null);
                  onDelete();
                }}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive-surface hover:text-destructive-foreground"
              >
                <Trash2 aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                <span>{COMMUNITY_COPY.detail.deleteLabel}</span>
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
