"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_COPY } from "@/data/auth";
import { submitEmailAuth } from "@/lib/supabase/auth-actions";
import { cn } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  email?: string;
  password?: string;
}

function validateFields(
  email: string,
  password: string,
  isSignup: boolean
): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = AUTH_COPY.validation.emailRequired;
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = AUTH_COPY.validation.emailInvalid;
  }
  if (!password) {
    errors.password = AUTH_COPY.validation.passwordRequired;
  } else if (isSignup && password.length < 8) {
    errors.password = AUTH_COPY.validation.passwordTooShort;
  }
  return errors;
}

export interface AuthEmailFormProps {
  mode: "login" | "signup";
  initialEmail: string;
  nextPath?: string;
  onError: (message: string) => void;
  onRequireOtp: (email: string) => void;
  onForgotPassword: (email: string) => void;
}

export function AuthEmailForm({
  mode,
  initialEmail,
  nextPath = "/learn",
  onError,
  onRequireOtp,
  onForgotPassword,
}: AuthEmailFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offerOtpLink, setOfferOtpLink] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const isSignup = mode === "signup";
  const hasPasswordValue = password.length > 0;

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    onError("");
    setOfferOtpLink(false);

    const errors = validateFields(email, password, isSignup);
    setEmailError(errors.email ?? "");
    setPasswordError(errors.password ?? "");
    if (errors.email || errors.password) {
      const invalidId = errors.email ? "auth-email" : "auth-password";
      document.getElementById(invalidId)?.focus();
      return;
    }

    setSubmitting(true);

    const outcome = await submitEmailAuth({
      mode,
      email,
      password,
      nextPath,
    });

    if (outcome.kind === "authenticated") {
      router.replace(outcome.needsOnboarding ? "/onboarding" : nextPath);
      router.refresh();
      return;
    }

    setSubmitting(false);

    if (outcome.kind === "require_otp") {
      onRequireOtp(outcome.email);
      return;
    }

    onError(outcome.message);
    setOfferOtpLink(Boolean(outcome.isUnconfirmedEmail));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="auth-email" className="text-xs font-medium text-foreground">
          {AUTH_COPY.fields.emailLabel}
        </label>
        <Input
          id="auth-email"
          type="email"
          dir="ltr"
          autoComplete="email"
          value={email}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "auth-email-error" : undefined}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError("");
          }}
          placeholder={AUTH_COPY.fields.emailPlaceholder}
          className="text-left"
        />
        {emailError ? (
          <p id="auth-email-error" className="text-xs leading-relaxed text-destructive">
            {emailError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="auth-password" className="text-xs font-medium text-foreground">
            {AUTH_COPY.fields.passwordLabel}
          </label>
          {!isSignup ? (
            <button
              type="button"
              onClick={() => onForgotPassword(email.trim())}
              className="text-xs font-medium text-primary transition-colors hover:text-primary-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {AUTH_COPY.fields.forgotPasswordLink}
            </button>
          ) : null}
        </div>
        <div dir="rtl" className="relative">
          <Input
            id="auth-password"
            type={showPassword ? "text" : "password"}
            dir={hasPasswordValue ? "ltr" : "rtl"}
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={password}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? "auth-password-error" : undefined}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError("");
            }}
            placeholder={
              isSignup
                ? AUTH_COPY.fields.passwordPlaceholderSignup
                : AUTH_COPY.fields.passwordPlaceholderLogin
            }
            className={cn(
              "text-start",
              hasPasswordValue ? "ps-11" : "pe-11"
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
            className="absolute inset-y-0 end-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-e-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" strokeWidth={1.75} className="size-4" />
            ) : (
              <Eye aria-hidden="true" strokeWidth={1.75} className="size-4" />
            )}
          </button>
        </div>
        {passwordError ? (
          <p id="auth-password-error" className="text-xs leading-relaxed text-destructive">
            {passwordError}
          </p>
        ) : null}
      </div>

      <Button type="submit" disabled={submitting} className="mt-1 w-full">
        {submitting ? (
          <>
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            <span>
              {isSignup
                ? AUTH_COPY.actions.signupLoading
                : AUTH_COPY.actions.loginLoading}
            </span>
          </>
        ) : isSignup ? (
          AUTH_COPY.actions.signupSubmit
        ) : (
          AUTH_COPY.actions.loginSubmit
        )}
      </Button>

      {offerOtpLink && email.trim() ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onRequireOtp(email.trim())}
          className="w-full text-xs text-primary"
        >
          {AUTH_COPY.actions.enterOtpForUnconfirmed}
        </Button>
      ) : null}
    </form>
  );
}
