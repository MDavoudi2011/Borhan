import Link from "next/link";
import { Clock } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { CURRICULUM_PREVIEW_COPY } from "@/data/landing";
import { getPublishedCurriculum } from "@/lib/curriculum";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export async function CurriculumPreviewSection() {
  const { units } = await getPublishedCurriculum();

  if (units.length === 0) return null;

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
          {units.map((unit) => {
            const playableCount = unit.lessons.filter(
              (lesson) => !lesson.comingSoon
            ).length;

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
                    "flex flex-col gap-2 border-b px-5 py-4 sm:px-6",
                    unit.comingSoon
                      ? "border-border bg-secondary/60 text-muted-foreground"
                      : "bg-math-dots border-primary-border bg-primary text-primary-foreground"
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold",
                          unit.comingSoon
                            ? "bg-secondary text-muted-foreground"
                            : "bg-primary-foreground/18 text-primary-foreground"
                        )}
                      >
                        {toPersianDigits(unit.order)}
                      </span>

                      <h3
                        className={cn(
                          "min-w-0 text-lg leading-snug font-bold",
                          unit.comingSoon
                            ? "text-foreground"
                            : "text-primary-foreground"
                        )}
                      >
                        <BidiText text={unit.title} />
                      </h3>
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
                      <span className="shrink-0 text-xs font-semibold text-primary-foreground/95">
                        {toPersianDigits(playableCount)} درس
                      </span>
                    )}
                  </div>

                  <p
                    className={cn(
                      "text-xs leading-[1.75] [text-wrap:balance] sm:text-sm",
                      unit.comingSoon ? "text-muted-foreground" : "opacity-90"
                    )}
                  >
                    <BidiText text={unit.summary} />
                  </p>
                </div>

                <ol className="flex flex-1 flex-col divide-y divide-border px-5 py-2 sm:px-6">
                  {unit.lessons.map((lesson) =>
                    lesson.comingSoon ? (
                      <li
                        key={lesson.id}
                        className="flex items-start gap-3 py-3.5"
                      >
                        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-background text-xs font-semibold text-muted-foreground">
                          {toPersianDigits(lesson.order)}
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-sm font-semibold text-muted-foreground">
                            <BidiText text={lesson.title} />
                          </span>
                          <span className="text-xs leading-[1.75] [text-wrap:balance] text-muted-foreground">
                            <BidiText text={lesson.summary} />
                          </span>
                        </div>
                      </li>
                    ) : (
                      <li key={lesson.id} className="py-2">
                        <Link
                          href={`/learn/${lesson.slug}`}
                          className="group flex min-h-[44px] items-start gap-3 rounded-lg py-1.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary">
                            {toPersianDigits(lesson.order)}
                          </span>
                          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                              <BidiText text={lesson.title} />
                            </span>
                            <span className="text-xs leading-[1.75] [text-wrap:balance] text-muted-foreground">
                              <BidiText text={lesson.summary} />
                            </span>
                          </div>
                        </Link>
                      </li>
                    )
                  )}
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
