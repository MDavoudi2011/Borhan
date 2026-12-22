"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { BorhanLogo } from "@/components/ui/borhan-logo";
import { Button } from "@/components/ui/button";
import { EditableAvatar } from "@/components/ui/editable-avatar";
import { Input } from "@/components/ui/input";
import { ONBOARDING_COPY } from "@/data/onboarding";

export interface OnboardingProfileStepProps {
  displayName: string;
  avatarPreviewUrl: string | null;
  avatarError: string;
  onDisplayNameChange: (next: string) => void;
  onSelectAvatarFile: (file: File) => void;
  onContinue: () => void;
}

export function OnboardingProfileStep({
  displayName,
  avatarPreviewUrl,
  avatarError,
  onDisplayNameChange,
  onSelectAvatarFile,
  onContinue,
}: OnboardingProfileStepProps) {
  const [nameError, setNameError] = useState("");
  const trimmedName = displayName.trim();

  function handleNameChange(next: string): void {
    onDisplayNameChange(next);
    if (nameError && next.trim().length >= 2) {
      setNameError("");
    }
  }

  function handleSubmit(event: React.FormEvent): void {
    event.preventDefault();
    if (trimmedName.length < 2) {
      setNameError(ONBOARDING_COPY.profile.nameValidationError);
      return;
    }
    setNameError("");
    onContinue();
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="animate-step-enter flex flex-col gap-7"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <BorhanLogo className="size-10 text-primary" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl leading-[1.35] font-extrabold tracking-tight text-foreground sm:text-[2.125rem]">
            {ONBOARDING_COPY.profile.welcomeHeading}
          </h1>
          <p className="mx-auto max-w-[44ch] text-sm leading-[1.9] text-muted-foreground sm:text-base">
            {ONBOARDING_COPY.profile.welcomeSubtitle}
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:p-7">
          <div className="flex flex-col items-center gap-3">
            <EditableAvatar
              src={avatarPreviewUrl}
              name={trimmedName || "برهان"}
              ariaLabel={
                avatarPreviewUrl
                  ? ONBOARDING_COPY.profile.changeAvatar
                  : ONBOARDING_COPY.profile.uploadAvatar
              }
              onSelectFile={onSelectAvatarFile}
            />

            {avatarError ? (
              <p
                role="alert"
                className="w-full rounded-xl border border-destructive-border bg-destructive-surface px-3 py-2 text-center text-xs text-destructive-foreground"
              >
                {avatarError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="onboarding-display-name"
              className="text-xs font-semibold text-foreground"
            >
              {ONBOARDING_COPY.profile.nameLabel}
            </label>
            <Input
              id="onboarding-display-name"
              type="text"
              autoComplete="name"
              maxLength={60}
              value={displayName}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "onboarding-display-name-error" : undefined}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={ONBOARDING_COPY.profile.namePlaceholder}
            />
            {nameError ? (
              <p
                id="onboarding-display-name-error"
                role="alert"
                className="text-xs leading-relaxed text-destructive"
              >
                {nameError}
              </p>
            ) : null}
          </div>
        </div>

        <Button type="submit" className="w-full gap-2">
          <span>{ONBOARDING_COPY.profile.continueCta}</span>
          <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
        </Button>
      </div>
    </form>
  );
}
