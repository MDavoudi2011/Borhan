"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { CLOSING_CTA_COPY } from "@/data/landing";

export function ClosingCtaActions() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div
          aria-hidden="true"
          className="h-11 w-40 animate-pulse rounded-xl bg-primary-foreground/20"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button
        variant="outline"
        size="lg"
        render={<Link href={CLOSING_CTA_COPY.primaryHref} />}
        nativeButton={false}
        className="border-primary-border bg-primary-foreground px-7 text-primary shadow-[2px_2px_0_0_var(--primary-border)] hover:bg-primary-foreground/90"
      >
        {user ? "ادامهٔ یادگیری" : CLOSING_CTA_COPY.primaryLabel}
      </Button>

      {!user ? (
        <Button
          variant="ghost"
          size="lg"
          render={<Link href={CLOSING_CTA_COPY.secondaryHref} />}
          nativeButton={false}
          className="border border-primary-foreground/35 px-6 text-primary-foreground hover:bg-primary-foreground/15"
        >
          {CLOSING_CTA_COPY.secondaryLabel}
        </Button>
      ) : null}
    </div>
  );
}

