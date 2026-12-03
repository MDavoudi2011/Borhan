import { BidiText } from "@/components/ui/bidi-text";
import { APPLICATIONS_SECTION } from "@/data/landing";
import { toPersianDigits } from "@/lib/format";

export function ApplicationsSection() {
  return (
    <section
      id="applications"
      aria-labelledby="applications-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-24 lg:col-span-5">
          <h2
            id="applications-heading"
            className="text-2xl leading-[1.4] font-bold text-foreground sm:text-[1.75rem]"
          >
            <BidiText text={APPLICATIONS_SECTION.heading} />
          </h2>
          <p className="max-w-[40ch] text-[0.9375rem] leading-[1.9] text-muted-foreground sm:text-base">
            <BidiText text={APPLICATIONS_SECTION.subtitle} />
          </p>
        </div>

        <ol className="min-w-0 divide-y divide-border border-t border-border lg:col-span-7 lg:border-t-0">
          {APPLICATIONS_SECTION.items.map((item) => {
            const ordinal = toPersianDigits(String(item.order).padStart(2, "0"));
            return (
              <li
                key={item.id}
                className="flex items-start gap-4 py-6 first:pt-6 last:pb-0 sm:gap-6 lg:first:pt-0"
              >
                <span
                  aria-hidden="true"
                  className="w-10 shrink-0 pt-0.5 text-2xl leading-none font-light tracking-tight text-primary tabular-nums select-none sm:w-12 sm:text-3xl"
                >
                  {ordinal}
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <h3 className="text-base leading-snug font-bold text-foreground sm:text-lg">
                    <BidiText text={item.title} />
                  </h3>
                  <p className="text-sm leading-[1.85] text-muted-foreground sm:text-[0.9375rem]">
                    <BidiText text={item.description} />
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
