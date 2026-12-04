"use client";

import { useRef } from "react";
import { Loader2, Pencil } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";

export interface EditableAvatarProps {
  src: string | null;
  name: string;
  uploading?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  onSelectFile: (file: File) => void;
}

export function EditableAvatar({
  src,
  name,
  uploading = false,
  disabled = false,
  ariaLabel = "انتخاب یا تغییر تصویر پروفایل",
  onSelectFile,
}: EditableAvatarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDisabled = disabled || uploading;

  function handleChange(event: React.ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      onSelectFile(file);
    }
  }

  return (
    <div className="relative inline-flex">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleChange}
        className="hidden"
      />

      <button
        type="button"
        disabled={isDisabled}
        onClick={() => fileInputRef.current?.click()}
        aria-label={ariaLabel}
        className="group relative inline-flex rounded-full outline-none transition-transform duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-wait"
      >
        <UserAvatar
          src={src}
          name={name}
          size="2xl"
          className={cn(
            "ring-2 ring-border transition-opacity duration-150",
            uploading ? "opacity-60" : "group-hover:opacity-90"
          )}
        />

        {uploading ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center rounded-full bg-backdrop/60 text-primary-foreground"
          >
            <Loader2 className="size-6 animate-spin" />
          </span>
        ) : null}

        <span
          aria-hidden="true"
          className="absolute bottom-0.5 end-0.5 flex size-8 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-xs transition-[background-color,transform] duration-150 group-hover:scale-105 group-hover:bg-primary-hover sm:size-9"
        >
          <Pencil strokeWidth={2} className="size-3.5 sm:size-4" />
        </span>
      </button>
    </div>
  );
}

