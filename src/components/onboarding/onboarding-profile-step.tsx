"use client";

import { ArrowLeft } from "lucide-react";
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
  const trimmedName = displayName.trim();
  const isValid = trimmedName.length >= 2;

  function handleSubmit(event: React.FormEvent): void {
    event.preventDefault();
    if (!isValid) return;
    onContinue();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-step-enter flex flex-col gap-6"
    >
      <div className="flex flex-col gap-1.5 text-center">
        <h1 className="text-2xl leading-[1.35] font-bold tracking-tight text-foreground sm:text-[1.75rem]">
          {ONBOARDING_COPY.profile.welcomeHeading}
        </h1>
        <p className="mx-auto max-w-[40ch] text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {ONBOARDING_COPY.profile.welcomeSubtitle}
        </p>
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col items-center gap-3 border-b border-border pb-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <span>{ONBOARDING_COPY.profile.avatarLabel}</span>
            <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {ONBOARDING_COPY.profile.optionalBadge}
            </span>
          </div>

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

          <p className="text-center text-[11px] text-muted-foreground">
            {ONBOARDING_COPY.profile.avatarHint}
          </p>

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
            required
            value={displayName}
            onChange={(e) => onDisplayNameChange(e.target.value)}
            placeholder={ONBOARDING_COPY.profile.namePlaceholder}
          />
          <p className="text-[11px] leading-[1.7] text-muted-foreground">
            {ONBOARDING_COPY.profile.nameHint}
          </p>
        </div>
      </div>

      <Button type="submit" disabled={!isValid} className="w-full gap-2">
        <span>{ONBOARDING_COPY.profile.continueCta}</span>
        <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
      </Button>
    </form>
  );
}
