import Link from "next/link";
import { ArrowLeft, Clock, GraduationCap, Trophy } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { CURRICULUM_PREVIEW_COPY } from "@/data/landing";
import { getPublishedCurriculum } from "@/lib/curriculum";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2
            id="curriculum-heading"
            className="text-2xl leading-[1.4] font-bold text-foreground sm:text-[1.75rem]"
          >
            {CURRICULUM_PREVIEW_COPY.heading}
          </h2>

          <Button
            variant="outline"
            render={<Link href="/learn" />}
            nativeButton={false}
          >
            {CURRICULUM_PREVIEW_COPY.enterRoadmapLabel}
          </Button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          {units.map((unit, unitIndex) => {
            const playableCount = unit.lessons.filter(
              (lesson) => !lesson.comingSoon
            ).length;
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
                    "px-5 py-4 sm:px-6",
                    unit.comingSoon
                      ? "border-b border-border bg-secondary/70 text-foreground"
                      : "bg-math-dots border-b border-unit-edge/50 bg-unit-solid text-unit-on-solid"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl text-base font-black sm:size-11 sm:text-lg",
                          unit.comingSoon
                            ? "bg-card text-muted-foreground"
                            : "bg-unit-on-solid/18 text-unit-on-solid"
                        )}
                      >
                        {toPersianDigits(unit.order)}
                      </span>

                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <h3
                          className={cn(
                            "text-base leading-snug font-bold sm:text-lg",
                            unit.comingSoon
                              ? "text-foreground"
                              : "text-unit-on-solid"
                          )}
                        >
                          <BidiText text={unit.title} />
                        </h3>
                        <p
                          className={cn(
                            "text-xs leading-[1.65] [text-wrap:balance] sm:text-sm",
                            unit.comingSoon
                              ? "text-muted-foreground"
                              : "text-unit-on-solid/90"
                          )}
                        >
                          <BidiText text={unit.summary} />
                        </p>
                      </div>
                    </div>

                    {unit.comingSoon ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
                        <Clock
                          aria-hidden="true"
                          strokeWidth={1.75}
                          className="size-3.5"
                        />
                        <span>به‌زودی</span>
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs font-semibold text-unit-on-solid/90">
                        {toPersianDigits(playableCount)} درس
                      </span>
                    )}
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
                          <div className="flex h-full items-start gap-3 px-5 py-3.5 sm:px-6">
                            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-background text-xs font-semibold text-muted-foreground">
                              {marker}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-sm font-semibold text-muted-foreground">
                                <BidiText text={lesson.title} />
                              </span>
                              <span className="text-xs leading-[1.7] [text-wrap:balance] text-muted-foreground">
                                <BidiText text={lesson.summary} />
                              </span>
                            </div>
                          </div>
                        ) : (
                          <Link
                            href={`/learn/${lesson.slug}`}
                            className="group flex h-full min-h-[56px] items-start gap-3 px-5 py-3.5 transition-colors outline-none hover:bg-muted/35 focus-visible:bg-muted/45 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
                          >
                            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-unit-surface text-xs font-bold text-unit-surface-ink transition-colors group-hover:bg-unit-solid group-hover:text-unit-on-solid">
                              {marker}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                              <span className="text-sm font-bold text-foreground transition-colors group-hover:text-unit-solid">
                                <BidiText text={lesson.title} />
                              </span>
                              <span className="text-xs leading-[1.7] [text-wrap:balance] text-muted-foreground">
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-secondary/40 px-5 py-4 sm:px-6">
            <span className="text-xs font-medium text-muted-foreground sm:text-sm">
              {toPersianDigits(units.length)} فصل آموزشی •{" "}
              {toPersianDigits(totalPlayableCount)} درس و آزمون تعاملی
            </span>
            <Button
              render={<Link href="/learn" />}
              nativeButton={false}
              className="gap-2 px-5"
            >
              <span>شروع مسیر یادگیری</span>
              <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
