import { cn } from "@/lib/utils";

export interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "inverted";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "size-8 rounded-lg",
  md: "size-9 rounded-xl",
  lg: "size-16 rounded-2xl",
} as const;

const ICON_CLASSES = {
  sm: "size-4",
  md: "size-5",
  lg: "size-8",
} as const;

export function BrandMark({
  size = "sm",
  variant = "primary",
  className,
}: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        SIZE_CLASSES[size],
        variant === "primary"
          ? "bg-primary text-primary-foreground"
          : "bg-primary-foreground text-primary",
        className
      )}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={ICON_CLASSES[size]}
      >
        {/* Formal proof turnstile (⊢) with concluding Q.E.D. mark */}
        <path d="M6 5v14" />
        <path d="M6 12h10" />
        <rect x="16.5" y="10" width="3.5" height="4" rx="0.75" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

