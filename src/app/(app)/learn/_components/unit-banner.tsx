import Link from "next/link";
import { ArrowLeft, Check, Clock, Lock } from "lucide-react";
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
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-sm font-extrabold text-muted-foreground">
            {toPersianDigits(unit.order)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base leading-snug font-bold text-foreground sm:text-lg">
                <BidiText text={unit.title} />
              </h2>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                <Clock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
                <span>به‌زودی</span>
              </span>
            </div>
            <p className="text-xs leading-[1.7] text-muted-foreground sm:text-sm">
              <BidiText text={unit.summary} />
            </p>
          </div>
        </div>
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
        "relative overflow-hidden rounded-2xl border px-4 py-4 sm:px-5 sm:py-4.5",
        isOpen &&
          "bg-math-dots border-unit-edge bg-unit-solid text-unit-on-solid shadow-[0_4px_0_0_var(--unit-edge)]",
        isLocked && "border-border/85 bg-card/92 text-foreground"
      )}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div
              aria-hidden="true"
              className={cn(
                "relative flex size-11 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold",
                isOpen
                  ? "border border-unit-on-solid/25 bg-unit-on-solid/16 text-unit-on-solid"
                  : "border border-border bg-secondary text-muted-foreground"
              )}
            >
              <span>{toPersianDigits(unit.order)}</span>
              {isCompleted ? (
                <span className="absolute -top-1 -end-1 flex size-4 items-center justify-center rounded-full bg-unit-on-solid text-unit-solid">
                  <Check strokeWidth={3} className="size-2.5" />
                </span>
              ) : isLocked ? (
                <span className="absolute -end-1 -bottom-1 flex size-4 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
                  <Lock strokeWidth={2.25} className="size-2.5" />
                </span>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h2
                  className={cn(
                    "text-base leading-snug font-bold sm:text-lg",
                    isLocked && "text-foreground/85"
                  )}
                >
                  <BidiText text={unit.title} />
                </h2>

                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    isOpen
                      ? "bg-unit-on-solid/16 text-unit-on-solid/95"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {isCompleted
                    ? "تکمیل شده"
                    : isLocked
                      ? `${toPersianDigits(totalInUnit)} درس`
                      : `${toPersianDigits(completedInUnit)} از ${toPersianDigits(totalInUnit)}`}
                </span>
              </div>

              <p
                className={cn(
                  "text-xs leading-[1.7] sm:text-sm",
                  isOpen ? "text-unit-on-solid/90" : "text-muted-foreground"
                )}
              >
                <BidiText text={unit.summary} />
              </p>
            </div>
          </div>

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
