"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, FolderGit2, LogOut, User } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Separator } from "@/components/ui/separator";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

export function UserProfileMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, displayName, avatarUrl, profileLoaded, signOut } = useAuth();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Derived so changing pathname automatically closes any open popover without an effect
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

  if (!user) return null;

  if (!profileLoaded && !displayName) {
    return (
      <div
        aria-hidden="true"
        className="h-11 w-32 animate-pulse rounded-xl bg-muted/70"
      />
    );
  }

  const label = displayName ?? "حساب کاربری";

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    setOpenMenuPath(null);
    router.refresh();
  }

  const isProfileActive =
    pathname === "/profile" || pathname.startsWith("/profile/");

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpenMenuPath((prev) => (prev === pathname ? null : pathname))}
        className={cn(
          "inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isProfileActive
            ? "border-primary/45 bg-primary/10 text-primary"
            : "border-border bg-background text-foreground hover:bg-muted"
        )}
      >
        <span className="sr-only">منوی حساب کاربری</span>
        <UserAvatar src={avatarUrl} name={label} size="xs" />

        <span className="max-w-[110px] truncate text-xs font-semibold sm:text-sm">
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
            onClick={() => setOpenMenuPath(null)}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <User
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span>صفحهٔ پروفایل</span>
          </Link>

          <Link
            role="menuitem"
            href="/projects?scope=mine"
            onClick={() => setOpenMenuPath(null)}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FolderGit2
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span>پروژه‌های من</span>
          </Link>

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
