"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_COPY } from "@/data/auth";
import { requestPasswordReset } from "@/lib/supabase/auth-actions";

export interface ForgotPasswordStepProps {
  initialEmail: string;
  onBackToLogin: () => void;
}

export function ForgotPasswordStep({
  initialEmail,
  onBackToLogin,
}: ForgotPasswordStepProps) {
  const [email, setEmail] = useState(initialEmail);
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

  if (sent) {
    return (
      <div className="animate-step-enter flex flex-col gap-5">
        <div className="flex items-center gap-2.5 text-success">
          <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-6 shrink-0" />
          <h1 className="text-xl font-bold text-foreground">
            {AUTH_COPY.forgotPassword.successTitle}
          </h1>
        </div>
        <p className="text-xs leading-[1.9] text-muted-foreground sm:text-sm">
          {AUTH_COPY.forgotPassword.successBody}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onBackToLogin}
          className="w-full gap-2"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
          <span>{AUTH_COPY.forgotPassword.backToLogin}</span>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="animate-step-enter flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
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

      <div className="flex flex-col gap-1.5">
        <label htmlFor="forgot-email" className="text-xs font-medium text-foreground">
          {AUTH_COPY.fields.emailLabel}
        </label>
        <Input
          id="forgot-email"
          type="email"
          dir="ltr"
          autoComplete="email"
          autoFocus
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

      <div className="border-t border-border pt-3 text-center">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBackToLogin}
          className="gap-1.5 text-xs text-muted-foreground"
        >
          <ArrowRight aria-hidden="true" className="size-3.5" />
          <span>{AUTH_COPY.forgotPassword.backToLogin}</span>
        </Button>
      </div>
    </form>
  );
}

