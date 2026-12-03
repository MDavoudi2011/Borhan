"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthShowcasePanel } from "@/components/auth/auth-showcase-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_COPY } from "@/data/auth";
import { updateAccountPassword } from "@/lib/supabase/profile-actions";
import { cn } from "@/lib/utils";

export function ResetPasswordCard() {
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setErrorMessage("");

    if (password.length < 8) {
      setErrorMessage(AUTH_COPY.validation.passwordTooShort);
      return;
    }
    if (password !== confirm) {
      setErrorMessage(AUTH_COPY.resetPassword.mismatchError);
      return;
    }

    setSubmitting(true);
    const error = await updateAccountPassword(password);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    setDone(true);
    await refreshUser();
    window.setTimeout(() => {
      router.replace("/learn");
      router.refresh();
    }, 900);
  }

  return (
    <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12 lg:max-w-4xl">
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-12">
        <AuthShowcasePanel />

        <div className="flex min-w-0 flex-col justify-center gap-5 p-5 sm:p-8 lg:col-span-7 lg:p-10">
          {loading ? (
            <div className="h-44 animate-pulse rounded-xl bg-secondary/50" />
          ) : done ? (
            <div className="animate-step-enter flex items-center gap-2.5 rounded-xl border border-success-border bg-success-surface px-4 py-3.5 text-sm font-medium text-success-foreground">
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />
              <span>{AUTH_COPY.resetPassword.successMessage}</span>
            </div>
          ) : !user ? (
            <div className="flex flex-col gap-4">
              <h1 className="text-xl font-bold text-foreground">
                {AUTH_COPY.resetPassword.title}
              </h1>
              <p className="text-sm leading-[1.85] text-muted-foreground">
                {AUTH_COPY.resetPassword.invalidSessionMessage}
              </p>
              <Button
                render={<Link href="/login?view=forgot" />}
                nativeButton={false}
                className="w-full"
              >
                {AUTH_COPY.resetPassword.requestNewLink}
              </Button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <h1 className="text-xl font-bold text-foreground sm:text-2xl">
                  {AUTH_COPY.resetPassword.title}
                </h1>
                <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
                  {AUTH_COPY.resetPassword.subtitle}
                </p>
              </div>

              {errorMessage ? (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs leading-relaxed text-destructive-foreground"
                >
                  {errorMessage}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reset-password" className="text-xs font-medium text-foreground">
                    {AUTH_COPY.resetPassword.newPasswordLabel}
                  </label>
                  <div dir="rtl" className="relative">
                    <Input
                      id="reset-password"
                      type={showPassword ? "text" : "password"}
                      dir={password.length > 0 ? "ltr" : "rtl"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={AUTH_COPY.resetPassword.newPasswordPlaceholder}
                      className={cn(
                        "text-start",
                        password.length > 0 ? "ps-11" : "pe-11"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? AUTH_COPY.fields.hidePasswordAria
                          : AUTH_COPY.fields.showPasswordAria
                      }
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
                  <label htmlFor="reset-confirm" className="text-xs font-medium text-foreground">
                    {AUTH_COPY.resetPassword.confirmLabel}
                  </label>
                  <Input
                    id="reset-confirm"
                    type={showPassword ? "text" : "password"}
                    dir={confirm.length > 0 ? "ltr" : "rtl"}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder={AUTH_COPY.resetPassword.confirmPlaceholder}
                    className="text-start"
                  />
                </div>

                <Button type="submit" disabled={submitting} className="mt-1 w-full">
                  {submitting ? (
                    <>
                      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                      <span>{AUTH_COPY.resetPassword.submitting}</span>
                    </>
                  ) : (
                    AUTH_COPY.resetPassword.submit
                  )}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
