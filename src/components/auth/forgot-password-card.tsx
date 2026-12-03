"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_COPY } from "@/data/auth";
import { requestPasswordReset } from "@/lib/supabase/auth-actions";

export function ForgotPasswordCard() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setErrorMessage("");
    setSubmitting(true);

    const error = await requestPasswordReset(email);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }

    setSent(true);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
        {sent ? (
          <div className="animate-step-enter flex flex-col gap-4">
            <div className="flex items-center gap-2.5 text-success">
              <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-6 shrink-0" />
              <h1 className="text-lg font-bold text-foreground">
                {AUTH_COPY.forgotPassword.successTitle}
              </h1>
            </div>
            <p className="text-xs leading-[1.9] text-muted-foreground sm:text-sm">
              {AUTH_COPY.forgotPassword.successBody}
            </p>
            <Button
              variant="outline"
              render={<Link href="/login" />}
              nativeButton={false}
              className="mt-1 w-full gap-2"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
              <span>{AUTH_COPY.forgotPassword.backToLogin}</span>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-xl font-bold text-foreground">
                {AUTH_COPY.forgotPassword.title}
              </h1>
              <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
                {AUTH_COPY.forgotPassword.subtitle}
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
                <label htmlFor="forgot-email" className="text-xs font-medium text-foreground">
                  {AUTH_COPY.fields.emailLabel}
                </label>
                <Input
                  id="forgot-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={AUTH_COPY.fields.emailPlaceholder}
                  className="text-left"
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    <span>{AUTH_COPY.forgotPassword.submitting}</span>
                  </>
                ) : (
                  AUTH_COPY.forgotPassword.submit
                )}
              </Button>
            </form>

            <div className="border-t border-border pt-3 text-center">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowRight aria-hidden="true" className="size-3.5" />
                <span>{AUTH_COPY.forgotPassword.backToLogin}</span>
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

