import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, Lock } from "lucide-react";
import { UnitTopicIcon } from "@/app/(app)/learn/_components/lesson-icons";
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
        "relative overflow-hidden rounded-2xl border px-5 py-5 sm:px-6 sm:py-5",
        isOpen &&
          "bg-math-dots border-unit-edge bg-unit-solid text-unit-on-solid shadow-[0_4px_0_0_var(--unit-edge)]",
        isLocked && "border-border/80 bg-card/90 text-foreground"
      )}
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                isOpen
                  ? "bg-unit-on-solid/15 text-unit-on-solid"
                  : "bg-secondary text-muted-foreground"
              )}
            >
              <UnitTopicIcon
                unitOrder={unit.order}
                aria-hidden="true"
                strokeWidth={1.9}
                className="size-[18px]"
              />
            </span>
            <span
              className={cn(
                "text-xs font-bold",
                isOpen ? "text-unit-on-solid/95" : "text-muted-foreground"
              )}
            >
              فصل {toPersianDigits(unit.order)}
            </span>
            {isActive ? (
              <span className="rounded-full bg-unit-on-solid/18 px-2 py-0.5 text-[11px] font-bold text-unit-on-solid">
                فصل فعال
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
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

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              className={cn(
                "text-lg leading-[1.4] font-bold sm:text-xl",
                isLocked && "text-foreground/85"
              )}
            >
              <BidiText text={unit.title} />
            </h2>
            <p
              className={cn(
                "text-xs leading-[1.8] sm:text-sm",
                isOpen ? "text-unit-on-solid/90" : "text-muted-foreground"
              )}
            >
              <BidiText text={unit.summary} />
            </p>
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
