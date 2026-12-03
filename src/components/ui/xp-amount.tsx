import { Zap } from "lucide-react";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface XpAmountProps {
  amount: number;
  signed?: boolean;
  showUnit?: boolean;
  unitLabel?: string;
  iconClassName?: string;
  className?: string;
}

export function XpAmount({
  amount,
  signed = true,
  showUnit = false,
  unitLabel = "امتیاز",
  iconClassName,
  className,
}: XpAmountProps) {
  const formatted = toPersianDigits(amount);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-sans font-semibold",
        className
      )}
    >
      <Zap
        aria-hidden="true"
        strokeWidth={2.1}
        className={cn("size-3.5 shrink-0", iconClassName)}
      />
      <span
        dir="ltr"
        className="inline-block font-sans [unicode-bidi:isolate]"
      >
        {signed ? `+${formatted}` : formatted}
      </span>
      {showUnit ? <span>{unitLabel}</span> : null}
    </span>
  );
}

