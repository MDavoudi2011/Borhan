import { HeroCtaActions } from "@/components/landing/hero-cta-actions";
import { HeroProofAnimation } from "@/components/landing/hero-proof-animation";
import { BidiText } from "@/components/ui/bidi-text";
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
            className="text-[2.125rem] leading-[1.3] font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.625rem] lg:leading-[1.3]"
          >
            <span className="block">{LANDING_HERO.headlineLine1}</span>
            <span className="block">
              <BidiText text={LANDING_HERO.headlineLine2} />
            </span>
          </h1>

          <p className="max-w-[44ch] text-[0.9375rem] leading-[1.85] text-muted-foreground sm:text-base">
            <BidiText text={LANDING_HERO.subtitle} />
          </p>

          <HeroCtaActions />
        </div>

        <div className="min-w-0 max-w-full lg:col-span-6">
          <HeroProofAnimation />
        </div>
      </div>
    </section>
  );
}
