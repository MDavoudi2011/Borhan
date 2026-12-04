"use client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditableAvatar } from "@/components/ui/editable-avatar";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";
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

  function handleSelectFile(file: File): void {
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
        <div className="flex flex-col items-center gap-2.5">
          <EditableAvatar
            src={activeAvatarSrc}
            name={name || initialName}
            disabled={saving}
            ariaLabel={PROFILE_COPY.editModal.choosePhoto}
            onSelectFile={handleSelectFile}
          />

          {activeAvatarSrc ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleRemovePhoto}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive-surface/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
              <span>{PROFILE_COPY.editModal.removePhoto}</span>
            </button>
          ) : null}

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
