"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Target, Trophy, User } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_TABS = [
  { href: "/learn", label: "خانه", icon: Home },
  { href: "/practice", label: "تمرین", icon: Target },
  { href: "/leaderboard", label: "رتبه‌بندی", icon: Trophy },
  { href: "/profile", label: "پروفایل", icon: User },
] as const;

export function AppBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="ناوبری اپلیکیشن"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
    >
      <div className="mx-auto grid w-full max-w-2xl grid-cols-4">
        {NAV_TABS.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                active
                  ? "font-bold text-primary"
                  : "font-medium text-muted-foreground hover:text-foreground"
              )}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2.5px] w-9 rounded-b-full bg-primary"
                />
              ) : null}
              <Icon
                aria-hidden="true"
                strokeWidth={active ? 2.25 : 1.75}
                className="size-5 shrink-0"
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
