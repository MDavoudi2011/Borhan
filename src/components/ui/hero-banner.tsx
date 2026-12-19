import { cn } from "@/lib/utils";

export type HeroBannerVariant =
  | "primary"
  | "unit"
  | "success"
  | "locked"
  | "dashed";

export interface HeroBannerProps {
  as?: "div" | "section";
  variant?: HeroBannerVariant;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Readonly<Record<HeroBannerVariant, string>> = {
  primary:
    "pattern-math-dots relative overflow-hidden rounded-2xl border border-primary-border bg-primary text-primary-foreground shadow-[0_4px_0_0_var(--primary-border)]",
  unit: "pattern-math-dots relative overflow-hidden rounded-2xl border border-unit-edge bg-unit-solid text-unit-on-solid shadow-[0_4px_0_0_var(--unit-edge)]",
  success:
    "relative overflow-hidden rounded-2xl border border-success-border bg-success-surface text-foreground",
  locked:
    "relative overflow-hidden rounded-2xl border border-border/85 bg-card/92 text-foreground",
  dashed: "rounded-2xl border border-dashed border-border bg-card/75",
};

export function HeroBanner({
  as: Tag = "div",
  variant = "primary",
  ariaLabel,
  className,
  children,
}: HeroBannerProps) {
  return (
    <Tag
      aria-label={ariaLabel}
      className={cn(VARIANT_CLASSES[variant], className)}
    >
      {children}
    </Tag>
  );
}

