"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Moon, Sun, User } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useThemeMode } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

export interface UserProfileMenuProps {
  compact?: boolean;
  showThemeToggle?: boolean;
}

export function UserProfileMenu({
  compact = false,
  showThemeToggle = false,
}: UserProfileMenuProps) {
  const router = useRouter();
  const { user, displayName, avatarUrl, signOut } = useAuth();
  const { isDark, toggleTheme } = useThemeMode();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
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

  if (!user) return null;

  const label = displayName ?? "حساب کاربری";

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="منوی حساب کاربری"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-background px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          compact && "border-transparent bg-transparent px-1.5 hover:bg-muted sm:px-2"
        )}
      >
        <UserAvatar src={avatarUrl} name={label} size="xs" />

        <span
          className={cn(
            "max-w-[110px] truncate text-xs font-semibold sm:text-sm",
            compact && "hidden sm:inline"
          )}
        >
          {label}
        </span>

        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <div
          role="menu"
          dir="rtl"
          className="animate-step-enter absolute end-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
        >
          <div className="flex flex-col gap-0.5 px-2.5 py-2">
            <span className="truncate text-sm font-semibold text-foreground">
              {label}
            </span>
            {user.email ? (
              <span
                dir="ltr"
                className="truncate text-left font-mono text-[11px] text-muted-foreground"
              >
                {user.email}
              </span>
            ) : null}
          </div>

          <Separator className="my-1" />

          <Link
            role="menuitem"
            href="/profile"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <User
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span>صفحهٔ پروفایل</span>
          </Link>

          {showThemeToggle ? (
            <button
              type="button"
              role="menuitem"
              onClick={toggleTheme}
              className="flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-lg px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2.5">
                {isDark ? (
                  <Sun
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                ) : (
                  <Moon
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                )}
                <span>{isDark ? "حالت روشن" : "حالت تیره"}</span>
              </span>
              <span className="text-xs text-muted-foreground">
                {isDark ? "تیره" : "روشن"}
              </span>
            </button>
          ) : null}

          <Separator className="my-1" />

          <button
            type="button"
            role="menuitem"
            disabled={signingOut}
            onClick={handleSignOut}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive-surface hover:text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <LogOut
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 shrink-0"
            />
            <span>{signingOut ? "در حال خروج..." : "خروج از حساب"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
