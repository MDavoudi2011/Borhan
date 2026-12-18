"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";
import { UserProfileMenu } from "@/components/layout/user-profile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { BidiText } from "@/components/ui/bidi-text";
import { BorhanLogo } from "@/components/ui/borhan-logo";
import { Button } from "@/components/ui/button";
import { LANDING_NAV } from "@/data/landing";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const ctaLabel = user ? "ادامهٔ یادگیری" : LANDING_NAV.ctaLabel;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 text-xl font-bold tracking-tight text-foreground transition-colors hover:text-primary"
          >
            <BorhanLogo className="size-7 text-primary" />
            <span>{LANDING_NAV.brand}</span>
          </Link>

          <nav
            aria-label="ناوبری اصلی"
            className="hidden items-center gap-1 md:flex"
          >
            {LANDING_NAV.links.map((item) => {
              const isActive =
                item.href === "/community" && pathname.startsWith("/community");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 font-bold text-primary"
                      : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <BidiText text={item.label} />
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle iconOnly />
            {loading ? (
              <>
                <div
                  aria-hidden="true"
                  className="h-10 w-24 animate-pulse rounded-lg bg-muted/70"
                />
                <div
                  aria-hidden="true"
                  className="h-10 w-28 animate-pulse rounded-lg bg-muted/70"
                />
              </>
            ) : (
              <>
                {user ? (
                  <UserProfileMenu />
                ) : (
                  <Button
                    variant="outline"
                    render={<Link href={LANDING_NAV.authHref} />}
                    nativeButton={false}
                    className="px-3.5"
                  >
                    {LANDING_NAV.authLabel}
                  </Button>
                )}
                <Button
                  render={<Link href={LANDING_NAV.ctaHref} />}
                  nativeButton={false}
                  className="px-4"
                >
                  {ctaLabel}
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {loading ? (
              <div
                aria-hidden="true"
                className="h-10 w-24 animate-pulse rounded-lg bg-muted/70"
              />
            ) : (
              <Button
                render={<Link href={LANDING_NAV.ctaHref} />}
                nativeButton={false}
                className="px-3.5"
              >
                {ctaLabel}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="باز کردن منو"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}
