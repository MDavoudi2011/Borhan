"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { LANDING_HERO } from "@/data/landing";

export function HeroCtaActions() {
  const { user } = useAuth();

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

