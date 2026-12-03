import Link from "next/link";
import { HeroProofAnimation } from "@/components/landing/hero-proof-animation";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { LANDING_HERO } from "@/data/landing";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="mx-auto w-full max-w-5xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex min-w-0 flex-col gap-4 sm:gap-5 lg:col-span-6">
          <h1
            id="hero-heading"
            className="text-[1.65rem] leading-[1.4] font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.35rem] lg:leading-[1.35]"
          >
            <span className="block">{LANDING_HERO.headlineLine1}</span>
            <span className="block">
              <BidiText text={LANDING_HERO.headlineLine2} />
            </span>
          </h1>

          <p className="max-w-[44ch] text-[0.9375rem] leading-[1.85] text-muted-foreground sm:text-base">
            <BidiText text={LANDING_HERO.subtitle} />
          </p>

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
        </div>

        <div className="min-w-0 max-w-full lg:col-span-6">
          <HeroProofAnimation />
        </div>
      </div>
    </section>
  );
}
