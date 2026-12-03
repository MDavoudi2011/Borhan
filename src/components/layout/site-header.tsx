"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, User } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";
import { ThemeToggle } from "@/components/theme-toggle";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { LANDING_NAV } from "@/data/landing";

export function SiteHeader() {
  const router = useRouter();
  const { user, displayName, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center text-xl font-bold tracking-tight text-primary transition-colors hover:text-primary-hover"
          >
            {LANDING_NAV.brand}
          </Link>

          <nav
            aria-label="ناوبری اصلی"
            className="hidden items-center gap-1 md:flex"
          >
            {LANDING_NAV.links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <BidiText text={item.label} />
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle iconOnly />
            {user ? (
              <>
                <span className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-medium text-foreground">
                  <User
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <span className="max-w-[120px] truncate">
                    {displayName ?? "حساب کاربری"}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className="gap-1.5 px-3 text-muted-foreground hover:text-foreground"
                >
                  <LogOut aria-hidden="true" strokeWidth={1.75} className="size-4" />
                  <span>خروج</span>
                </Button>
              </>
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
              {LANDING_NAV.ctaLabel}
            </Button>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Button
              render={<Link href={LANDING_NAV.ctaHref} />}
              nativeButton={false}
              className="px-3.5"
            >
              {LANDING_NAV.ctaLabel}
            </Button>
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
