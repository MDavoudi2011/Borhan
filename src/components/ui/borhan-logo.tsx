import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

export interface BorhanLogoProps extends SVGProps<SVGSVGElement> {
  className?: string;
}

export function BorhanLogo({ className, ...props }: BorhanLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-6 shrink-0", className)}
      {...props}
    >
      <path
        d="M20 5.5 L20 12.8 C20 14.7 18.5 16 16.5 16 L7 16 C5.3 16 4 14.7 4 13 L4 8.8 L7 8.8 L7 12.8 L16.8 12.8 L16.8 5.5 Z"
        fill="currentColor"
      />
      <rect
        x="10.1"
        y="17.8"
        width="3.8"
        height="3.8"
        rx="0.65"
        fill="currentColor"
      />
    </svg>
  );
}

