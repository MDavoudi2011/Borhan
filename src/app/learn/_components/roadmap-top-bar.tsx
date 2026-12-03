"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Flame,
  LogIn,
  LogOut,
  Sparkles,
  User,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";

export interface RoadmapTopBarProps {
  completedCount: number;
  totalPlayableCount: number;
  streak: number;
  xp: number;
}

export function RoadmapTopBar({
  completedCount,
  totalPlayableCount,
  streak,
  xp,
}: RoadmapTopBarProps) {
  const router = useRouter();
  const { user, displayName, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-[44px] shrink-0 items-center text-lg font-bold tracking-tight text-primary transition-colors hover:text-primary-hover sm:text-xl"
        >
          برهان
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <div
            aria-label="خلاصهٔ پیشرفت"
            className="flex items-center gap-1.5 sm:gap-2.5"
          >
            <div
              title="درس‌های تکمیل‌شده"
              className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 text-xs tabular-nums sm:px-2.5"
            >
              <span className="flex size-5 items-center justify-center rounded-md bg-success-surface text-success">
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5"
                />
              </span>
              <span className="font-semibold text-foreground">
                {toPersianDigits(`${completedCount}/${totalPlayableCount}`)}
              </span>
              <span className="hidden text-muted-foreground sm:inline">درس</span>
            </div>

            <div
              title="روزهای پیوسته"
              className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 text-xs tabular-nums sm:px-2.5"
            >
              <span className="flex size-5 items-center justify-center rounded-md bg-hint-surface text-hint">
                <Flame aria-hidden="true" strokeWidth={2} className="size-3.5" />
              </span>
              <span className="font-semibold text-foreground">
                {toPersianDigits(streak)}
              </span>
              <span className="hidden text-muted-foreground md:inline">
                روز
              </span>
            </div>

            <div
              title="امتیاز تجربه"
              className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 text-xs tabular-nums sm:px-2.5"
            >
              <span className="flex size-5 items-center justify-center rounded-md bg-accent text-primary">
                <Sparkles
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5"
                />
              </span>
              <span className="font-semibold text-foreground">
                {toPersianDigits(xp)}
              </span>
              <span className="hidden text-muted-foreground md:inline">
                امتیاز
              </span>
            </div>
          </div>

          <ThemeToggle iconOnly />

          {user ? (
            <div className="flex items-center gap-1">
              <span
                title={displayName ?? "حساب کاربری"}
                className="hidden max-w-[96px] items-center gap-1 truncate px-1.5 text-xs font-medium text-foreground sm:inline-flex"
              >
                <User
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="truncate">{displayName ?? "حساب"}</span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={signingOut}
                onClick={handleSignOut}
                title="خروج از حساب"
                aria-label="خروج از حساب"
                className="text-muted-foreground hover:text-foreground"
              >
                <LogOut aria-hidden="true" strokeWidth={1.75} className="size-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              render={<Link href="/login" />}
              nativeButton={false}
              title="ورود به حساب"
              aria-label="ورود به حساب"
              className="text-muted-foreground hover:text-foreground"
            >
              <LogIn aria-hidden="true" strokeWidth={1.75} className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
