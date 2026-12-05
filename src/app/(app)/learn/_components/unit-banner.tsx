import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, Lock } from "lucide-react";
import type { RoadmapUnitItem } from "@/app/(app)/learn/_components/roadmap-types";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export type UnitBannerStatus =
  | "active"
  | "completed"
  | "unlocked"
  | "locked"
  | "coming-soon";

export interface UnitBannerProps {
  unit: RoadmapUnitItem;
  status: UnitBannerStatus;
  completedInUnit: number;
  continueHref?: string;
}

export function UnitBanner({
  unit,
  status,
  completedInUnit,
  continueHref,
}: UnitBannerProps) {
  const totalInUnit = unit.lessons.filter((item) => !item.comingSoon).length;
  const percent =
    !unit.comingSoon && totalInUnit > 0
      ? Math.round((completedInUnit / totalInUnit) * 100)
      : 0;

  if (status === "coming-soon") {
    return (
      <div className="flex items-start justify-between gap-3 rounded-2xl border border-dashed border-border bg-card/75 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-xl font-black text-muted-foreground sm:size-[52px] sm:text-2xl">
            {toPersianDigits(unit.order)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 className="text-lg leading-snug font-bold text-foreground sm:text-xl">
              <BidiText text={unit.title} />
            </h2>
            <p className="text-xs leading-[1.65] [text-wrap:balance] text-muted-foreground sm:text-sm">
              <BidiText text={unit.summary} />
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-[11px] leading-none font-semibold text-muted-foreground">
          <Clock aria-hidden="true" strokeWidth={1.75} className="size-3" />
          <span>به‌زودی</span>
        </span>
      </div>
    );
  }

  const isActive = status === "active";
  const isCompleted = status === "completed";
  const isLocked = status === "locked";
  const isOpen = isActive || isCompleted || status === "unlocked";

  const ctaLabel = isActive
    ? "ادامهٔ یادگیری"
    : isCompleted
      ? "مرور فصل"
      : completedInUnit > 0
        ? "ادامهٔ فصل"
        : "ورود به فصل";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4",
        isOpen &&
          "bg-math-dots border-unit-edge bg-unit-solid text-unit-on-solid shadow-[0_4px_0_0_var(--unit-edge)]",
        isLocked && "border-border/85 bg-card/92 text-foreground"
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-xl text-xl font-black sm:size-[52px] sm:text-2xl",
                isOpen
                  ? "bg-unit-on-solid/18 text-unit-on-solid"
                  : "bg-secondary text-muted-foreground"
              )}
            >
              {toPersianDigits(unit.order)}
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2
                className={cn(
                  "text-lg leading-snug font-bold sm:text-xl",
                  isLocked && "text-foreground/85"
                )}
              >
                <BidiText text={unit.title} />
              </h2>
              <p
                className={cn(
                  "text-xs leading-[1.65] [text-wrap:balance] sm:text-sm",
                  isOpen ? "text-unit-on-solid/90" : "text-muted-foreground"
                )}
              >
                <BidiText text={unit.summary} />
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 sm:flex-col sm:items-end sm:justify-start sm:gap-1.5">
            <div className="text-[11px] leading-none font-semibold">
              {isCompleted ? (
                <span className="inline-flex items-center gap-1 text-unit-on-solid/95">
                  <CheckCircle2
                    aria-hidden="true"
                    strokeWidth={2}
                    className="size-3"
                  />
                  <span>تکمیل شده</span>
                </span>
              ) : isLocked ? (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Lock
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-3"
                  />
                  <span>{toPersianDigits(totalInUnit)} درس</span>
                </span>
              ) : (
                <span className="text-unit-on-solid/90">
                  {toPersianDigits(completedInUnit)} از{" "}
                  {toPersianDigits(totalInUnit)} درس
                </span>
              )}
            </div>

            {continueHref && isOpen ? (
              <Button
                variant="outline"
                render={<Link href={continueHref} />}
                nativeButton={false}
                className="min-h-[44px] shrink-0 gap-2 border-unit-edge bg-unit-on-solid px-4 text-unit-solid shadow-[0_2px_0_0_var(--unit-edge)] hover:bg-unit-on-solid/92"
              >
                <span>{ctaLabel}</span>
                <ArrowLeft
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-4"
                />
              </Button>
            ) : null}
          </div>
        </div>

        <div
          role="progressbar"
          aria-label={`پیشرفت فصل ${toPersianDigits(unit.order)}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className={cn(
            "h-1.5 w-full overflow-hidden rounded-full",
            isOpen ? "bg-unit-on-solid/25" : "bg-secondary"
          )}
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-300 ease-out",
              isOpen ? "bg-unit-on-solid" : "bg-primary"
            )}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
