import Link from "next/link";
import { X } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toPersianDigits } from "@/lib/format";

export interface LessonTopBarProps {
  lessonTitle: string;
  currentStepNumber: number;
  totalSteps: number;
  progressPercent: number;
  closeHref?: string;
  closeAriaLabel?: string;
}

export function LessonTopBar({
  lessonTitle,
  currentStepNumber,
  totalSteps,
  progressPercent,
  closeHref = "/learn",
  closeAriaLabel = "خروج و بازگشت به مسیر یادگیری",
}: LessonTopBarProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-4xl items-center gap-1.5 px-2.5 py-2 sm:gap-2 sm:px-4 sm:py-2.5">
        <Button
          variant="ghost"
          size="icon"
          render={<Link href={closeHref} />}
          nativeButton={false}
          aria-label={closeAriaLabel}
          className="-ms-1.5 shrink-0 text-muted-foreground hover:text-foreground"
        >
          <X strokeWidth={2} className="size-5" />
        </Button>

        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:gap-1.5">
          <div className="flex items-center justify-between gap-2.5">
            <span className="truncate text-[13px] font-semibold text-foreground sm:text-sm">
              <BidiText text={lessonTitle} />
            </span>
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground sm:text-xs">
              {toPersianDigits(currentStepNumber)} از{" "}
              {toPersianDigits(totalSteps)}
            </span>
          </div>
          <Progress
            value={progressPercent}
            aria-label="پیشرفت درس"
            className="[&_[data-slot=progress-track]]:h-2 sm:[&_[data-slot=progress-track]]:h-2.5"
          />
        </div>
      </div>
    </header>
  );
}
