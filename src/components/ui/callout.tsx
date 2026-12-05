import * as React from "react";
import { AlertCircle, CheckCircle2, Lightbulb } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils";

const calloutVariants = cva(
  "flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed",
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
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn("mt-0.5 size-4 shrink-0", TONE_ICON_CLASSES[tone])}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold">
          <BidiText text={title} />
        </p>
        {children ? <div>{children}</div> : null}
        {codeSnippet ? (
          <code
            dir="ltr"
            className="mt-1.5 block max-w-full overflow-x-auto rounded-md border border-border bg-card px-2.5 py-1.5 text-left font-mono text-xs text-foreground"
          >
            {codeSnippet}
          </code>
        ) : null}
      </div>
    </div>
  );
}

export { Callout, calloutVariants };

