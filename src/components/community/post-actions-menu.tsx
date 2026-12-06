"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Flag,
  Link2,
  Lock,
  MoreHorizontal,
  Pencil,
  Pin,
  Trash2,
  Unlock,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { COMMUNITY_COPY } from "@/data/community";
import { cn } from "@/lib/utils";

export interface PostActionsMenuProps {
  copyUrl?: string;
  canModify: boolean;
  isAdmin?: boolean;
  isPinned?: boolean;
  isClosed?: boolean;
  adminBusy?: boolean;
  showReport: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onReport?: () => void;
  onTogglePin?: () => void;
  onToggleClose?: () => void;
}

export function PostActionsMenu({
  copyUrl,
  canModify,
  isAdmin = false,
  isPinned = false,
  isClosed = false,
  adminBusy = false,
  showReport,
  onEdit,
  onDelete,
  onReport,
  onTogglePin,
  onToggleClose,
}: PostActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") setOpen(false);
    }

    function handlePointerDown(event: PointerEvent): void {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  async function handleCopyLink(): Promise<void> {
    const targetUrl =
      copyUrl && typeof window !== "undefined"
        ? copyUrl.startsWith("http")
          ? copyUrl
          : `${window.location.origin}${copyUrl}`
        : typeof window !== "undefined"
          ? window.location.href
          : "";
    if (!targetUrl) return;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={COMMUNITY_COPY.detail.moreActionsLabel}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MoreHorizontal aria-hidden="true" strokeWidth={2} className="size-4" />
      </button>

      {open ? (
        <div
          role="menu"
          dir="rtl"
          className="animate-step-enter absolute end-0 top-full z-40 mt-1.5 w-48 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleCopyLink()}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check aria-hidden="true" strokeWidth={2.1} className="size-3.5 text-success" />
            ) : (
              <Link2
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 text-muted-foreground"
              />
            )}
            <span>
              {copied
                ? COMMUNITY_COPY.detail.linkCopiedLabel
                : COMMUNITY_COPY.detail.copyLinkLabel}
            </span>
          </button>

          {isAdmin && onTogglePin && onToggleClose ? (
            <>
              <Separator className="my-1" />
              <button
                type="button"
                role="menuitem"
                disabled={adminBusy}
                onClick={() => {
                  setOpen(false);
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
                  setOpen(false);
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
            </>
          ) : null}

          {canModify && onEdit ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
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

          {showReport && onReport ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onReport();
              }}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Flag
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 text-muted-foreground"
              />
              <span>{COMMUNITY_COPY.detail.reportActionLabel}</span>
            </button>
          ) : null}

          {canModify && onDelete ? (
            <>
              <Separator className="my-1" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onDelete();
                }}
                className={cn(
                  "flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive-surface hover:text-destructive-foreground"
                )}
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
