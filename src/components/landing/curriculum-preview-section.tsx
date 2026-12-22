import Link from "next/link";
import { ArrowLeft, Clock, GraduationCap, Trophy } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { CURRICULUM_PREVIEW_COPY } from "@/data/landing";
import { getPublishedCurriculum } from "@/lib/curriculum";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CurriculumPreviewFallback() {
  return (
    <section
      aria-busy="true"
      className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <div className="h-8 w-36 animate-pulse rounded bg-muted/70 sm:h-9 sm:w-44" />
          <div className="h-9 w-28 animate-pulse rounded-lg bg-muted/60" />
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    </section>
  );
}

export async function CurriculumPreviewSection() {
  const { units, totalPlayableCount } = await getPublishedCurriculum();

  if (units.length === 0) return null;

  return (
    <section
      id="curriculum"
      aria-labelledby="curriculum-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="curriculum-heading"
            className="text-xl leading-[1.4] font-bold text-foreground sm:text-[1.75rem]"
          >
            {CURRICULUM_PREVIEW_COPY.heading}
          </h2>

          <Button
            variant="outline"
            render={<Link href="/learn" />}
            nativeButton={false}
            className="shrink-0 whitespace-nowrap"
          >
            {CURRICULUM_PREVIEW_COPY.enterRoadmapLabel}
          </Button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          {units.map((unit, unitIndex) => {
            const hasFullWidthLast = unit.lessons.length % 2 === 1;

            return (
              <div
                key={unit.id}
                className={cn(
                  `unit-theme-${unit.order % 6}`,
                  unitIndex > 0 && "border-t border-border"
                )}
              >
                <div
                  className={cn(
                    "px-3.5 py-3 sm:px-6 sm:py-4",
                    unit.comingSoon
                      ? "border-b border-border bg-secondary/70 text-foreground"
                      : "bg-math-dots border-b border-unit-edge/50 bg-unit-solid text-unit-on-solid"
                  )}
                >
                  <div className="grid grid-cols-[auto_1fr] items-center gap-x-2.5 gap-y-1.5 sm:gap-x-3.5 sm:gap-y-0.5">
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-black sm:row-span-2 sm:size-11 sm:rounded-xl sm:text-lg",
                        unit.comingSoon
                          ? "bg-card text-muted-foreground"
                          : "bg-unit-on-solid/18 text-unit-on-solid"
                      )}
                    >
                      {toPersianDigits(unit.order)}
                    </span>

                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <h3
                        className={cn(
                          "min-w-0 text-[15px] leading-snug font-bold sm:text-lg",
                          unit.comingSoon
                            ? "text-foreground"
                            : "text-unit-on-solid"
                        )}
                      >
                        <BidiText text={unit.title} />
                      </h3>

                      {unit.comingSoon ? (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] leading-none font-semibold text-muted-foreground sm:text-xs">
                          <Clock
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className="size-3 sm:size-3.5"
                          />
                          <span>به‌زودی</span>
                        </span>
                      ) : null}
                    </div>

                    <p
                      className={cn(
                        "col-span-2 text-[11px] leading-[1.6] [text-wrap:balance] sm:col-span-1 sm:text-sm sm:leading-[1.65]",
                        unit.comingSoon
                          ? "text-muted-foreground"
                          : "text-unit-on-solid/90"
                      )}
                    >
                      <BidiText text={unit.summary} />
                    </p>
                  </div>
                </div>

                <ol className="grid grid-cols-1 md:grid-cols-2">
                  {unit.lessons.map((lesson, idx) => {
                    const isFullRow =
                      hasFullWidthLast && idx === unit.lessons.length - 1;
                    const needsRightDivider = !isFullRow && idx % 2 === 0;
                    const rowBorderClass =
                      idx === 0
                        ? ""
                        : idx === 1
                          ? "border-t border-border md:border-t-0"
                          : "border-t border-border";

                    const isFinalExam = lesson.slug === "unit-5-exam";
                    const marker = lesson.isExam ? (
                      isFinalExam ? (
                        <Trophy
                          aria-hidden="true"
                          strokeWidth={2}
                          className="size-3.5"
                        />
                      ) : (
                        <GraduationCap
                          aria-hidden="true"
                          strokeWidth={2}
                          className="size-3.5"
                        />
                      )
                    ) : (
                      toPersianDigits(lesson.order)
                    );

                    return (
                      <li
                        key={lesson.id}
                        className={cn(
                          "min-w-0",
                          rowBorderClass,
                          needsRightDivider && "md:border-e md:border-border",
                          isFullRow && "md:col-span-2"
                        )}
                      >
                        {lesson.comingSoon ? (
                          <div className="flex h-full items-start gap-2.5 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3.5">
                            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-background text-[11px] font-semibold text-muted-foreground sm:size-7 sm:text-xs">
                              {marker}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-[13px] leading-snug font-semibold text-muted-foreground sm:text-sm">
                                <BidiText text={lesson.title} />
                              </span>
                              <span className="text-[11px] leading-[1.6] [text-wrap:balance] text-muted-foreground sm:text-xs sm:leading-[1.7]">
                                <BidiText text={lesson.summary} />
                              </span>
                            </div>
                          </div>
                        ) : (
                          <Link
                            href={`/learn/${lesson.slug}`}
                            className="group flex h-full min-h-[52px] items-start gap-2.5 px-3.5 py-2.5 transition-colors outline-none hover:bg-muted/35 focus-visible:bg-muted/45 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-[56px] sm:gap-3 sm:px-6 sm:py-3.5"
                          >
                            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-unit-surface text-[11px] font-bold text-unit-surface-ink transition-colors group-hover:bg-unit-solid group-hover:text-unit-on-solid sm:size-7 sm:text-xs">
                              {marker}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-[13px] leading-snug font-bold text-foreground transition-colors group-hover:text-unit-solid sm:text-sm">
                                <BidiText text={lesson.title} />
                              </span>
                              <span className="text-[11px] leading-[1.6] [text-wrap:balance] text-muted-foreground sm:text-xs sm:leading-[1.7]">
                                <BidiText text={lesson.summary} />
                              </span>
                            </div>
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}

          <div className="flex items-center justify-between gap-3 border-t border-border bg-secondary/40 px-4 py-3.5 sm:px-6">
            <span className="text-xs font-semibold text-muted-foreground sm:text-sm">
              {toPersianDigits(units.length)} فصل و{" "}
              {toPersianDigits(totalPlayableCount)} درس
            </span>
            <Button
              render={<Link href="/learn" />}
              nativeButton={false}
              className="shrink-0 gap-2 whitespace-nowrap px-4 sm:px-5"
            >
              <span>شروع یادگیری</span>
              <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
