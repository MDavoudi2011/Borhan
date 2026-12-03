import Link from "next/link";
import { BookOpen, Clock } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { getLessonBySlug, UNITS } from "@/content";
import { CURRICULUM_PREVIEW_COPY } from "@/data/landing";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CurriculumPreviewSection() {
  return (
    <section
      id="curriculum"
      aria-labelledby="curriculum-heading"
      className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="flex flex-col gap-8">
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

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {UNITS.map((unit) => {
            const playableLessons = unit.lessonSlugs.flatMap((slug) => {
              const lesson = getLessonBySlug(slug);
              return lesson ? [lesson] : [];
            });

            return (
              <div
                key={unit.id}
                className={cn(
                  "flex min-w-0 flex-col overflow-hidden rounded-2xl border",
                  unit.comingSoon
                    ? "border-dashed border-border bg-card/75"
                    : "border-primary/35 bg-card"
                )}
              >
                <div
                  className={cn(
                    "flex flex-col gap-1.5 border-b px-5 py-4 sm:px-6",
                    unit.comingSoon
                      ? "border-border bg-secondary/60 text-muted-foreground"
                      : "bg-math-dots border-primary-border bg-primary text-primary-foreground"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      {unit.comingSoon ? (
                        <Clock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
                      ) : (
                        <BookOpen aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
                      )}
                      <span>فصل {toPersianDigits(unit.order)}</span>
                    </span>
                    {unit.comingSoon ? <span>به‌زودی</span> : null}
                  </div>
                  <h3
                    className={cn(
                      "text-lg leading-snug font-bold",
                      unit.comingSoon ? "text-foreground" : "text-primary-foreground"
                    )}
                  >
                    {unit.title}
                  </h3>
                  <p
                    className={cn(
                      "text-xs leading-[1.8] sm:text-sm",
                      unit.comingSoon ? "text-muted-foreground" : "opacity-90"
                    )}
                  >
                    {unit.summary}
                  </p>
                </div>

                <ol className="flex flex-1 flex-col divide-y divide-border px-5 py-2 sm:px-6">
                  {playableLessons.map((lesson) => (
                    <li key={lesson.id} className="py-2">
                      <Link
                        href={`/learn/${lesson.slug}`}
                        className="group flex min-h-[44px] items-start gap-3 rounded-lg py-1.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary tabular-nums">
                          {toPersianDigits(lesson.order)}
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                            <BidiText text={lesson.title} />
                          </span>
                          <span className="text-xs leading-[1.75] text-muted-foreground">
                            <BidiText text={lesson.summary} />
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                  {unit.upcomingLessons.map((lesson) => (
                    <li key={lesson.id} className="flex items-start gap-3 py-3.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-background text-xs font-semibold text-muted-foreground tabular-nums">
                        {toPersianDigits(lesson.order)}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-sm font-semibold text-muted-foreground">
                          <BidiText text={lesson.title} />
                        </span>
                        <span className="text-xs leading-[1.75] text-muted-foreground">
                          <BidiText text={lesson.summary} />
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>

                {!unit.comingSoon ? (
                  <div className="border-t border-border bg-secondary/40 px-5 py-3.5 sm:px-6">
                    <Button
                      render={<Link href="/learn" />}
                      nativeButton={false}
                      className="w-full"
                    >
                      شروع فصل {toPersianDigits(unit.order)}
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
