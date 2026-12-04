"use client";

import { useState } from "react";
import { Calendar, Pencil } from "lucide-react";
import { EditableAvatar } from "@/components/ui/editable-avatar";
import { PROFILE_COPY } from "@/data/profile";
import {
  formatPersianJoinDate,
  saveProfileChanges,
  validateAvatarFile,
} from "@/lib/supabase/profile-actions";

export interface ProfileIdentityCardProps {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  email: string | undefined;
  createdAt: string | undefined;
  onEdit: () => void;
  onAvatarUpdated: (nextUrl: string | null) => void;
}

export function ProfileIdentityCard({
  userId,
  displayName,
  avatarUrl,
  email,
  createdAt,
  onEdit,
  onAvatarUpdated,
}: ProfileIdentityCardProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const name = displayName?.trim() || PROFILE_COPY.fallbackName;
  const joinDate = formatPersianJoinDate(createdAt);

  async function handleSelectAvatar(file: File): Promise<void> {
    const validationError = validateAvatarFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError("");
    setUploading(true);
    const result = await saveProfileChanges({
      userId,
      displayName: name,
      currentAvatarUrl: avatarUrl,
      newAvatarFile: file,
      removeAvatar: false,
    });
    setUploading(false);

    if (result.error) {
      setUploadError(result.error);
      return;
    }

    onAvatarUpdated(result.avatarUrl);
  }

  return (
    <section className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-5 py-6 text-center sm:py-7">
      <EditableAvatar
        src={avatarUrl}
        name={name}
        uploading={uploading}
        ariaLabel="تغییر تصویر پروفایل"
        onSelectFile={handleSelectAvatar}
      />

      {uploadError ? (
        <p
          role="alert"
          className="w-full max-w-xs rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2 text-xs text-destructive-foreground"
        >
          {uploadError}
        </p>
      ) : null}

      <div className="flex max-w-full flex-col items-center gap-1">
        <div className="flex max-w-full items-center justify-center gap-1.5">
          <h2 className="max-w-full truncate text-xl font-bold text-foreground">
            {name}
          </h2>
          <button
            type="button"
            onClick={onEdit}
            aria-label={PROFILE_COPY.editProfileButton}
            title={PROFILE_COPY.editProfileButton}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Pencil aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
          </button>
        </div>

        {email ? (
          <p
            dir="ltr"
            className="max-w-full truncate font-mono text-xs text-muted-foreground"
          >
            {email}
          </p>
        ) : null}

        {joinDate ? (
          <p className="inline-flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
            <Calendar aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
            <span>
              {PROFILE_COPY.joinedPrefix} {joinDate}
            </span>
          </p>
        ) : null}
      </div>
    </section>
  );
}
