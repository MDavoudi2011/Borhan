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
      <div className="mx-auto flex w-full max-w-4xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6">
        <Button
          variant="ghost"
          size="icon"
          render={<Link href={closeHref} />}
          nativeButton={false}
          aria-label={closeAriaLabel}
        >
          <X strokeWidth={1.75} />
        </Button>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
              <BidiText text={lessonTitle} />
            </span>
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              {toPersianDigits(currentStepNumber)} از{" "}
              {toPersianDigits(totalSteps)}
            </span>
          </div>
          <Progress value={progressPercent} aria-label="پیشرفت درس" />
        </div>
      </div>
    </header>
  );
}
