"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROFILE_COPY } from "@/data/profile";
import {
  saveProfileChanges,
  validateAvatarFile,
} from "@/lib/supabase/profile-actions";

export interface EditProfileModalProps {
  userId: string;
  initialName: string;
  initialAvatarUrl: string | null;
  onClose: () => void;
  onSaved: (next: {
    displayName: string;
    avatarUrl: string | null;
    removed: boolean;
  }) => void;
}

export function EditProfileModal({
  userId,
  initialName,
  initialAvatarUrl,
  onClose,
  onSaved,
}: EditProfileModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initialName);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const activeAvatarSrc = removeAvatar ? null : (previewUrl ?? initialAvatarUrl);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setErrorMessage("");
    setRemoveAvatar(false);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemovePhoto(): void {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSelectedFile(null);
    setRemoveAvatar(true);
    setErrorMessage("");
  }

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setErrorMessage("");

    if (!name.trim()) {
      setErrorMessage(PROFILE_COPY.editModal.nameEmptyError);
      return;
    }

    setSaving(true);
    const result = await saveProfileChanges({
      userId,
      displayName: name,
      currentAvatarUrl: initialAvatarUrl,
      newAvatarFile: selectedFile,
      removeAvatar,
    });
    setSaving(false);

    if (result.error) {
      setErrorMessage(result.error);
      return;
    }

    onSaved({
      displayName: result.displayName,
      avatarUrl: result.avatarUrl,
      removed: removeAvatar && !selectedFile,
    });
    onClose();
  }

  return (
    <ModalDialog open title={PROFILE_COPY.editModal.title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3">
          <UserAvatar
            src={activeAvatarSrc}
            name={name || initialName}
            size="xl"
            className="ring-2 ring-border"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => fileInputRef.current?.click()}
              className="gap-1.5 px-3.5"
            >
              <Camera aria-hidden="true" strokeWidth={1.75} className="size-4" />
              <span>{PROFILE_COPY.editModal.choosePhoto}</span>
            </Button>

            {activeAvatarSrc ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={handleRemovePhoto}
                className="gap-1.5 px-3 text-destructive hover:bg-destructive-surface/60 hover:text-destructive"
              >
                <Trash2 aria-hidden="true" strokeWidth={1.75} className="size-4" />
                <span>{PROFILE_COPY.editModal.removePhoto}</span>
              </Button>
            ) : null}
          </div>

          <span className="text-[11px] text-muted-foreground">
            {PROFILE_COPY.editModal.photoHint}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edit-profile-name"
            className="text-xs font-medium text-foreground"
          >
            {PROFILE_COPY.editModal.nameLabel}
          </label>
          <Input
            id="edit-profile-name"
            type="text"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={PROFILE_COPY.editModal.namePlaceholder}
          />
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs text-destructive-foreground"
          >
            {errorMessage}
          </p>
        ) : null}

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              <span>{PROFILE_COPY.editModal.savingButton}</span>
            </>
          ) : (
            PROFILE_COPY.editModal.saveButton
          )}
        </Button>
      </form>
    </ModalDialog>
  );
}

