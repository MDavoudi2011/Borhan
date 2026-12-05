"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { LANDING_HERO } from "@/data/landing";

export function HeroCtaActions() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <div
          aria-hidden="true"
          className="h-11 w-36 animate-pulse rounded-xl bg-muted/70"
        />
        <div
          aria-hidden="true"
          className="h-11 w-32 animate-pulse rounded-xl bg-muted/70"
        />
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button
          size="lg"
          render={<Link href="/learn" />}
          nativeButton={false}
          className="px-6"
        >
          ادامهٔ یادگیری
        </Button>

        <Button
          variant="outline"
          size="lg"
          render={<Link href="/profile" />}
          nativeButton={false}
          className="px-5"
        >
          صفحهٔ پروفایل
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <Button
        size="lg"
        render={<Link href={LANDING_HERO.primaryCtaHref} />}
        nativeButton={false}
        className="px-6"
      >
        {LANDING_HERO.primaryCtaLabel}
      </Button>

      <Button
        variant="outline"
        size="lg"
        render={<Link href={LANDING_HERO.secondaryCtaHref} />}
        nativeButton={false}
        className="px-5"
      >
        {LANDING_HERO.secondaryCtaLabel}
      </Button>
    </div>
  );
}

