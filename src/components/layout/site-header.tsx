"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { HeaderShell } from "@/components/layout/header-shell";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";
import { UserProfileMenu } from "@/components/layout/user-profile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { LANDING_NAV } from "@/data/landing";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function useIsHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const hydrated = useIsHydrated();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const ctaLabel = user ? "ادامهٔ یادگیری" : LANDING_NAV.ctaLabel;

  return (
    <>
      <HeaderShell
        brandHref="/"
        brandLabel={LANDING_NAV.brand}
        center={
          <nav
            aria-label="ناوبری اصلی"
            className="hidden items-center gap-1 md:flex"
          >
            {LANDING_NAV.links.map((item) => {
              const isActive =
                (item.href === "/community" && pathname.startsWith("/community")) ||
                (item.href === "/projects" && pathname.startsWith("/projects"));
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
        }
        actions={
          <>
            <div className="hidden items-center gap-2 md:flex">
              <ThemeToggle iconOnly />
              {!hydrated || loading ? (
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
              {!hydrated || loading ? (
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
          </>
        }
      />

      <MobileNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}
