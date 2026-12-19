"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { HeaderShell } from "@/components/layout/header-shell";
import { UserProfileMenu } from "@/components/layout/user-profile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { APP_TOP_NAV_TABS, isAppTabActive } from "@/data/navigation";
import { cn } from "@/lib/utils";

interface PendingNavigation {
  readonly href: string;
  readonly from: string;
}

const emptySubscribe = () => () => {};

function useIsHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function AppTopNav() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const hydrated = useIsHydrated();
  const [pendingNav, setPendingNav] = useState<PendingNavigation | null>(null);

  const isNavigating =
    pendingNav !== null &&
    pendingNav.from === pathname &&
    pendingNav.href !== pathname;
  const activePath = isNavigating ? pendingNav.href : pathname;

  useEffect(() => {
    if (!isNavigating) return;
    const timer = window.setTimeout(() => {
      setPendingNav(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [isNavigating]);

  return (
    <>
      {isNavigating ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] overflow-hidden bg-primary/15"
        >
          <div className="animate-nav-progress h-full w-2/5 rounded-full bg-primary" />
        </div>
      ) : null}

      <HeaderShell
        brandHref="/learn"
        className="hidden lg:block"
        center={
          <nav
            aria-label="ناوبری اپلیکیشن"
            className="flex items-center gap-1"
          >
            {APP_TOP_NAV_TABS.map((tab) => {
              const active = isAppTabActive(activePath, tab.href);
              const isExactCurrent = isAppTabActive(pathname, tab.href);
              const Icon = tab.icon;

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  prefetch={true}
                  onClick={() => {
                    if (tab.href !== pathname) {
                      setPendingNav({ href: tab.href, from: pathname });
                    }
                  }}
                  aria-current={isExactCurrent ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/10 font-bold text-primary"
                      : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    strokeWidth={active ? 2.2 : 1.8}
                    className="size-4 shrink-0"
                  />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        }
        actions={
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle iconOnly />
            {!hydrated || loading ? (
              <div
                aria-hidden="true"
                className="h-10 w-24 animate-pulse rounded-lg bg-muted/70"
              />
            ) : user ? (
              <UserProfileMenu />
            ) : (
              <Button
                variant="outline"
                render={<Link href="/login" />}
                nativeButton={false}
                className="px-4"
              >
                ورود
              </Button>
            )}
          </div>
        }
      />
    </>
  );
}
