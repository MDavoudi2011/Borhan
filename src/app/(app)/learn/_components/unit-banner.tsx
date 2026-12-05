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
      <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-border bg-card/75 px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-sm font-extrabold text-muted-foreground">
              {toPersianDigits(unit.order)}
            </span>
            <h2 className="min-w-0 text-lg leading-snug font-bold text-foreground sm:text-xl">
              <BidiText text={unit.title} />
            </h2>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
            <Clock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
            <span>به‌زودی</span>
          </span>
        </div>

        <p className="text-xs leading-[1.75] [text-wrap:balance] text-muted-foreground sm:text-sm">
          <BidiText text={unit.summary} />
        </p>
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
        "relative overflow-hidden rounded-2xl border px-4 py-4 sm:px-5",
        isOpen &&
          "bg-math-dots border-unit-edge bg-unit-solid text-unit-on-solid shadow-[0_4px_0_0_var(--unit-edge)]",
        isLocked && "border-border/85 bg-card/92 text-foreground"
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold",
                isOpen
                  ? "bg-unit-on-solid/18 text-unit-on-solid"
                  : "bg-secondary text-muted-foreground"
              )}
            >
              {toPersianDigits(unit.order)}
            </span>

            <h2
              className={cn(
                "min-w-0 text-lg leading-snug font-bold sm:text-xl",
                isLocked && "text-foreground/85"
              )}
            >
              <BidiText text={unit.title} />
            </h2>
          </div>

          <div className="shrink-0 text-xs font-semibold">
            {isCompleted ? (
              <span className="inline-flex items-center gap-1 text-unit-on-solid">
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5"
                />
                <span>تکمیل شده</span>
              </span>
            ) : isLocked ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Lock
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-3.5"
                />
                <span>{toPersianDigits(totalInUnit)} درس</span>
              </span>
            ) : (
              <span className="text-unit-on-solid/95">
                {toPersianDigits(completedInUnit)} از{" "}
                {toPersianDigits(totalInUnit)} درس
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <p
            className={cn(
              "text-xs leading-[1.75] [text-wrap:balance] sm:text-sm",
              isOpen ? "text-unit-on-solid/90" : "text-muted-foreground"
            )}
          >
            <BidiText text={unit.summary} />
          </p>

          {continueHref && isOpen ? (
            <Button
              variant="outline"
              render={<Link href={continueHref} />}
              nativeButton={false}
              className="min-h-[44px] shrink-0 gap-2 border-unit-edge bg-unit-on-solid px-4 text-unit-solid shadow-[0_2px_0_0_var(--unit-edge)] hover:bg-unit-on-solid/92"
            >
              <span>{ctaLabel}</span>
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
          className={cn(
            "mt-1 h-1.5 w-full overflow-hidden rounded-full",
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
