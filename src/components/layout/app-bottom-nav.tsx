"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessagesSquare, Target, Trophy, User } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_TABS = [
  { href: "/learn", label: "خانه", icon: Home },
  { href: "/practice", label: "تمرین", icon: Target },
  { href: "/community", label: "انجمن", icon: MessagesSquare },
  { href: "/leaderboard", label: "رتبه‌بندی", icon: Trophy },
  { href: "/profile", label: "پروفایل", icon: User },
] as const;

interface PendingNavigation {
  readonly href: string;
  readonly from: string;
}

function isTabActive(currentPath: string, tabHref: string): boolean {
  return currentPath === tabHref || currentPath.startsWith(`${tabHref}/`);
}

export function AppBottomNav() {
  const pathname = usePathname();
  const [pendingNav, setPendingNav] = useState<PendingNavigation | null>(null);

  const isNavigating =
    pendingNav !== null &&
    pendingNav.from === pathname &&
    pendingNav.href !== pathname;
  const activePath = isNavigating ? pendingNav.href : pathname;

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

      <nav
        aria-label="ناوبری اپلیکیشن"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
      >
        <div className="mx-auto grid w-full max-w-2xl grid-cols-5">
          {NAV_TABS.map((tab) => {
            const active = isTabActive(activePath, tab.href);
            const isExactCurrent = isTabActive(pathname, tab.href);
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
                  "relative flex min-h-[58px] min-w-0 flex-col items-center justify-center gap-1 px-1 text-[11px] whitespace-nowrap transition-[color,transform] duration-150 outline-none active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-1.5 sm:text-xs",
                  active
                    ? "font-bold text-primary"
                    : "font-medium text-muted-foreground hover:text-foreground"
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-primary transition-all duration-150 sm:w-9"
                  />
                ) : null}
                <Icon
                  aria-hidden="true"
                  strokeWidth={active ? 2.25 : 1.75}
                  className="size-5 shrink-0"
                />
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
