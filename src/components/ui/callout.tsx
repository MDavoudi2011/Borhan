import * as React from "react";
import { AlertCircle, CheckCircle2, Lightbulb } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils";

const calloutVariants = cva(
  "flex flex-col gap-1.5 rounded-xl border p-3 text-[13px] leading-[1.75] sm:gap-2 sm:p-4 sm:text-sm sm:leading-relaxed",
  {
    variants: {
      tone: {
        verified:
          "border-success-border bg-success-surface text-success-foreground",
        error:
          "border-destructive-border bg-destructive-surface text-destructive-foreground",
        hint: "border-hint-border bg-hint-surface text-hint-foreground",
      },
    },
    defaultVariants: {
      tone: "verified",
    },
  }
);

const TONE_ICONS = {
  verified: CheckCircle2,
  error: AlertCircle,
  hint: Lightbulb,
} as const;

const TONE_ICON_CLASSES = {
  verified: "text-success",
  error: "text-destructive",
  hint: "text-hint",
} as const;

export type CalloutTone = keyof typeof TONE_ICONS;

export interface CalloutProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof calloutVariants> {
  tone: CalloutTone;
  title: string;
  codeSnippet?: string;
}

function Callout({
  tone,
  title,
  codeSnippet,
  children,
  className,
  ...props
}: CalloutProps) {
  const Icon = TONE_ICONS[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      data-slot="callout"
      data-tone={tone}
      className={cn(calloutVariants({ tone, className }))}
      {...props}
    >
      <div className="flex items-center gap-2">
        <Icon
          aria-hidden="true"
          strokeWidth={1.85}
          className={cn("size-4 shrink-0", TONE_ICON_CLASSES[tone])}
        />
        <p className="min-w-0 leading-snug font-semibold">
          <BidiText text={title} />
        </p>
      </div>
      {children ? <div className="min-w-0">{children}</div> : null}
      {codeSnippet ? (
        <code
          dir="ltr"
          className="mt-0.5 block max-w-full overflow-x-auto rounded-md border border-border bg-card px-2.5 py-1.5 text-left font-mono text-xs text-foreground"
        >
          {codeSnippet}
        </code>
      ) : null}
    </div>
  );
}

export { Callout, calloutVariants };

