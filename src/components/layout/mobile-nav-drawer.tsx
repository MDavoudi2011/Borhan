"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, User, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { BidiText } from "@/components/ui/bidi-text";
import { BorhanLogo } from "@/components/ui/borhan-logo";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { LANDING_NAV } from "@/data/landing";
import { cn } from "@/lib/utils";

export interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNavDrawer({ open, onClose }: MobileNavDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, displayName, loading, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    onClose();
    router.refresh();
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="منوی ناوبری"
      className="fixed inset-0 z-50 md:hidden"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="animate-in fade-in fixed inset-0 bg-backdrop backdrop-blur-sm duration-200"
      />

      <div className="animate-in slide-in-from-right fixed inset-y-0 start-0 flex w-[min(300px,85vw)] flex-col border-e border-border bg-card duration-200">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <Link
            href="/"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-2.5 text-xl font-bold tracking-tight text-foreground"
          >
            <BorhanLogo className="size-7 text-primary" />
            <span>{LANDING_NAV.brand}</span>
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="بستن منو"
          >
            <X strokeWidth={1.75} />
          </Button>
        </div>

        <nav
          aria-label="ناوبری موبایل"
          className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
        >
          {LANDING_NAV.links.map((item) => {
            const isActive =
              (item.href === "/community" && pathname.startsWith("/community")) ||
              (item.href === "/projects" && pathname.startsWith("/projects"));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center rounded-xl px-3 text-sm transition-colors",
                  isActive
                    ? "bg-primary/10 font-bold text-primary"
                    : "font-medium text-foreground hover:bg-muted"
                )}
              >
                <BidiText text={item.label} />
              </Link>
            );
          })}

          {user ? (
            <Link
              href="/profile"
              onClick={onClose}
              className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <User
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 text-muted-foreground"
              />
              <span>صفحهٔ پروفایل ({displayName ?? "حساب کاربری"})</span>
            </Link>
          ) : null}

          <Separator className="my-3" />

          <div className="flex items-center justify-between px-1 py-1">
            <span className="text-xs font-medium text-muted-foreground">
              پوستهٔ نمایش
            </span>
            <ThemeToggle />
          </div>
        </nav>

        <div className="flex flex-col gap-2.5 border-t border-border p-4">
          {loading ? (
            <>
              <div
                aria-hidden="true"
                className="h-11 w-full animate-pulse rounded-lg bg-muted/70"
              />
              <div
                aria-hidden="true"
                className="h-11 w-full animate-pulse rounded-lg bg-muted/70"
              />
            </>
          ) : (
            <>
              <Button
                render={<Link href={LANDING_NAV.ctaHref} onClick={onClose} />}
                nativeButton={false}
                className="w-full"
              >
                {user ? "ادامهٔ یادگیری" : LANDING_NAV.ctaLabel}
              </Button>

              {user ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className="w-full gap-2 border-destructive-border bg-destructive-surface/45 text-destructive hover:bg-destructive-surface hover:text-destructive-foreground"
                >
                  <LogOut aria-hidden="true" strokeWidth={1.75} className="size-4" />
                  <span>{signingOut ? "در حال خروج..." : "خروج از حساب"}</span>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  render={<Link href={LANDING_NAV.authHref} onClick={onClose} />}
                  nativeButton={false}
                  className="w-full"
                >
                  {LANDING_NAV.authLabel}
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
