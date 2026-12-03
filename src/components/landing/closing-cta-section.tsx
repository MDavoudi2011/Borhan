import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CLOSING_CTA_COPY } from "@/data/landing";

export function ClosingCtaSection() {
  return (
    <section
      aria-labelledby="closing-cta-heading"
      className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="bg-math-dots flex min-w-0 flex-col items-center gap-5 rounded-2xl border border-primary-border bg-primary px-5 py-9 text-center text-primary-foreground shadow-[3px_3px_0_0_var(--primary-border)] sm:px-10 sm:py-12">
        <div className="flex flex-col items-center gap-2.5">
          <h2
            id="closing-cta-heading"
            className="text-xl leading-[1.45] font-bold sm:text-2xl lg:text-[1.75rem]"
          >
            {CLOSING_CTA_COPY.heading}
          </h2>
          <p className="max-w-[48ch] text-sm leading-[1.85] opacity-90 sm:text-base">
            {CLOSING_CTA_COPY.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="outline"
            size="lg"
            render={<Link href={CLOSING_CTA_COPY.primaryHref} />}
            nativeButton={false}
            className="border-primary-border bg-card px-7 text-foreground shadow-[2px_2px_0_0_var(--primary-border)] hover:bg-background"
          >
            {CLOSING_CTA_COPY.primaryLabel}
          </Button>

          <Button
            variant="ghost"
            size="lg"
            render={<Link href={CLOSING_CTA_COPY.secondaryHref} />}
            nativeButton={false}
            className="border border-primary-foreground/35 px-6 text-primary-foreground hover:bg-primary-foreground/15"
          >
            {CLOSING_CTA_COPY.secondaryLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}
