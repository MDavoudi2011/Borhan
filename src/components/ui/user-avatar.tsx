"use client";

import { useState } from "react";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  variant?: "default" | "primary" | "inverted";
  className?: string;
}

const SIZE_MAP = {
  xs: { box: "size-7 text-xs", icon: "size-3.5" },
  sm: { box: "size-9 text-xs", icon: "size-4" },
  md: { box: "size-12 text-base", icon: "size-5" },
  lg: { box: "size-14 text-xl", icon: "size-6" },
  xl: { box: "size-20 text-2xl", icon: "size-8" },
  "2xl": { box: "size-24 text-3xl sm:size-28 sm:text-4xl", icon: "size-10 sm:size-11" },
} as const;

const VARIANT_MAP = {
  default: "bg-secondary text-foreground",
  primary: "bg-accent text-primary",
  inverted: "bg-primary-foreground/20 text-primary-foreground",
} as const;

function getSafeAvatarSrc(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("https://") || trimmed.startsWith("blob:")) {
    return trimmed;
  }
  return null;
}

export function UserAvatar({
  src,
  name,
  size = "sm",
  variant = "primary",
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeSrc = getSafeAvatarSrc(src);
  const showImage = Boolean(safeSrc && failedSrc !== safeSrc);
  const initial = name?.trim().charAt(0) ?? "";
  const dims = SIZE_MAP[size];

  return (
    <span
      data-slot="avatar"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none",
        dims.box,
        !showImage && VARIANT_MAP[variant],
        className
      )}
    >
      {showImage && safeSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeSrc}
          alt={name?.trim() || "تصویر کاربر"}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(safeSrc)}
          className="size-full object-cover"
        />
      ) : initial ? (
        <span aria-hidden="true">{initial}</span>
      ) : (
        <User aria-hidden="true" strokeWidth={1.75} className={dims.icon} />
      )}
    </span>
  );
}
