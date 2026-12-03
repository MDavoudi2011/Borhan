"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { PROFILE_COPY } from "@/data/profile";
import { updateAccountPassword } from "@/lib/supabase/profile-actions";
import { cn } from "@/lib/utils";

export interface PasswordModalProps {
  hasPassword: boolean;
  onClose: () => void;
  onUpdated: () => Promise<void>;
}

export function PasswordModal({
  hasPassword,
  onClose,
  onUpdated,
}: PasswordModalProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const modalTitle = hasPassword
    ? PROFILE_COPY.passwordModal.changeTitle
    : PROFILE_COPY.passwordModal.setTitle;

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setErrorMessage("");

    if (password.length < 8) {
      setErrorMessage(PROFILE_COPY.passwordModal.shortError);
      return;
    }
    if (password !== confirm) {
      setErrorMessage(PROFILE_COPY.passwordModal.mismatchError);
      return;
    }

    setSaving(true);
    const error = await updateAccountPassword(password);
    setSaving(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    setSaved(true);
    await onUpdated();
    window.setTimeout(onClose, 900);
  }

  return (
    <ModalDialog open title={modalTitle} onClose={onClose}>
      {saved ? (
        <div
          role="status"
          className="animate-step-enter flex items-center gap-2.5 rounded-xl border border-success-border bg-success-surface px-4 py-3.5 text-sm font-medium text-success-foreground"
        >
          <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
          <span>{PROFILE_COPY.passwordModal.savedSuccess}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {!hasPassword ? (
            <p className="text-xs leading-[1.85] text-muted-foreground">
              {PROFILE_COPY.passwordModal.setHint}
            </p>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="modal-new-password"
              className="text-xs font-medium text-foreground"
            >
              {PROFILE_COPY.passwordModal.newPasswordLabel}
            </label>
            <div dir="rtl" className="relative">
              <Input
                id="modal-new-password"
                type={showPassword ? "text" : "password"}
                dir={password.length > 0 ? "ltr" : "rtl"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={PROFILE_COPY.passwordModal.newPasswordPlaceholder}
                className={cn(
                  "text-start",
                  password.length > 0 ? "ps-11" : "pe-11"
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
                className="absolute inset-y-0 end-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-e-lg text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" strokeWidth={1.75} className="size-4" />
                ) : (
                  <Eye aria-hidden="true" strokeWidth={1.75} className="size-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="modal-confirm-password"
              className="text-xs font-medium text-foreground"
            >
              {PROFILE_COPY.passwordModal.confirmLabel}
            </label>
            <Input
              id="modal-confirm-password"
              type={showPassword ? "text" : "password"}
              dir={confirm.length > 0 ? "ltr" : "rtl"}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={PROFILE_COPY.passwordModal.confirmPlaceholder}
              className="text-start"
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

          <Button type="submit" disabled={saving} className="mt-1 w-full">
            {saving ? (
              <>
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                <span>{PROFILE_COPY.passwordModal.savingButton}</span>
              </>
            ) : (
              PROFILE_COPY.passwordModal.saveButton
            )}
          </Button>
        </form>
      )}
    </ModalDialog>
  );
}

