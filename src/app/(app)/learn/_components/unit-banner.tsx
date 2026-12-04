import Link from "next/link";
import { ArrowLeft, BookOpen, Clock } from "lucide-react";
import type { RoadmapUnitItem } from "@/app/(app)/learn/_components/roadmap-types";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";

export interface UnitBannerProps {
  unit: RoadmapUnitItem;
  completedInUnit: number;
  continueHref?: string;
}

export function UnitBanner({
  unit,
  completedInUnit,
  continueHref,
}: UnitBannerProps) {
  const totalInUnit = unit.lessons.filter((item) => !item.comingSoon).length;
  const percent =
    !unit.comingSoon && totalInUnit > 0
      ? Math.round((completedInUnit / totalInUnit) * 100)
      : 0;

  if (unit.comingSoon) {
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-border bg-card/75 px-5 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
            <span>فصل {toPersianDigits(unit.order)}</span>
          </span>
          <span>به‌زودی</span>
        </div>

        <h2 className="text-lg leading-[1.4] font-bold text-foreground sm:text-xl">
          <BidiText text={unit.title} />
        </h2>
        <p className="text-xs leading-[1.8] text-muted-foreground sm:text-sm">
          <BidiText text={unit.summary} />
        </p>
      </div>
    );
  }

  return (
    <div className="bg-math-dots relative overflow-hidden rounded-2xl border border-primary-border bg-primary px-5 py-5 text-primary-foreground shadow-[3px_3px_0_0_var(--primary-border)] sm:px-6 sm:py-6">
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-95">
            <BookOpen aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
            <span>فصل {toPersianDigits(unit.order)}</span>
          </span>

          <span className="text-xs font-semibold opacity-95">
            {toPersianDigits(completedInUnit)} از {toPersianDigits(totalInUnit)}{" "}
            درس
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-lg leading-[1.4] font-bold sm:text-xl">
              <BidiText text={unit.title} />
            </h2>
            <p className="text-xs leading-[1.8] opacity-90 sm:text-sm">
              <BidiText text={unit.summary} />
            </p>
          </div>

          {continueHref ? (
            <Button
              variant="outline"
              render={<Link href={continueHref} />}
              nativeButton={false}
              className="shrink-0 gap-2 border-primary-border bg-primary-foreground px-4 text-primary shadow-[2px_2px_0_0_var(--primary-border)] hover:bg-primary-foreground/90"
            >
              <span>ادامهٔ یادگیری</span>
              <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
            </Button>
          ) : null}
        </div>

        <div
          role="progressbar"
          aria-label={`پیشرفت فصل ${toPersianDigits(unit.order)}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 w-full overflow-hidden rounded-full bg-primary-foreground/25"
        >
          <div
            className="h-full rounded-full bg-primary-foreground transition-[width] duration-300 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
