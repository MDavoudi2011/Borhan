"use client";

import { useState } from "react";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  variant?: "default" | "primary" | "inverted";
  className?: string;
}

const SIZE_MAP = {
  xs: { box: "size-7 text-xs", icon: "size-3.5" },
  sm: { box: "size-9 text-xs", icon: "size-4" },
  md: { box: "size-12 text-base", icon: "size-5" },
  lg: { box: "size-14 text-xl", icon: "size-6" },
  xl: { box: "size-20 text-2xl", icon: "size-8" },
} as const;

const VARIANT_MAP = {
  default: "bg-secondary text-foreground",
  primary: "bg-accent text-primary",
  inverted: "bg-primary-foreground/20 text-primary-foreground",
} as const;

export function UserAvatar({
  src,
  name,
  size = "sm",
  variant = "primary",
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = src?.trim() || null;
  const showImage = Boolean(cleanSrc && failedSrc !== cleanSrc);
  const initial = name?.trim().charAt(0) ?? "";
  const dims = SIZE_MAP[size];

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none",
        dims.box,
        !showImage && VARIANT_MAP[variant],
        className
      )}
    >
      {showImage && cleanSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cleanSrc}
          alt={name?.trim() || "تصویر کاربر"}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(cleanSrc)}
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

