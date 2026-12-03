import { LeanComparisonBlock } from "@/components/landing/lean-comparison-block";
import { BidiText } from "@/components/ui/bidi-text";
import { WHAT_IS_LEAN_SECTION } from "@/data/landing";

export function WhatIsLeanSection() {
  return (
    <section
      id="what-is-lean"
      aria-labelledby="what-is-lean-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <h2
            id="what-is-lean-heading"
            className="text-2xl leading-[1.4] font-bold text-foreground sm:text-[1.75rem]"
          >
            <BidiText text={WHAT_IS_LEAN_SECTION.heading} />
          </h2>

          <div className="flex flex-col gap-3">
            {WHAT_IS_LEAN_SECTION.paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="text-[0.9375rem] leading-[1.85] text-muted-foreground sm:text-base"
              >
                <BidiText text={paragraph} />
              </p>
            ))}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <LeanComparisonBlock />
        </div>
      </div>
    </section>
  );
}
