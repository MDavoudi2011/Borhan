"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AUTH_COPY } from "@/data/auth";
import { submitEmailAuth } from "@/lib/supabase/auth-actions";

export interface AuthEmailFormProps {
  mode: "login" | "signup";
  initialEmail: string;
  onError: (message: string) => void;
  onRequireOtp: (email: string) => void;
}

export function AuthEmailForm({
  mode,
  initialEmail,
  onError,
  onRequireOtp,
}: AuthEmailFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [offerOtpLink, setOfferOtpLink] = useState(false);

  const isSignup = mode === "signup";

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    onError("");
    setOfferOtpLink(false);
    setSubmitting(true);

    const outcome = await submitEmailAuth({
      mode,
      email,
      password,
      displayName: isSignup ? displayName : undefined,
    });

    if (outcome.kind === "authenticated") {
      router.replace("/learn");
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
      {isSignup ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="auth-display-name" className="text-xs font-medium text-foreground">
            {AUTH_COPY.fields.displayNameLabel}
          </label>
          <Input
            id="auth-display-name"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={AUTH_COPY.fields.displayNamePlaceholder}
          />
        </div>
      ) : null}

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
          onChange={(e) => setEmail(e.target.value)}
          placeholder={AUTH_COPY.fields.emailPlaceholder}
          className="text-left"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="auth-password" className="text-xs font-medium text-foreground">
          {AUTH_COPY.fields.passwordLabel}
        </label>
        <div dir="ltr" className="relative">
          <Input
            id="auth-password"
            type={showPassword ? "text" : "password"}
            dir="ltr"
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              isSignup
                ? AUTH_COPY.fields.passwordPlaceholderSignup
                : AUTH_COPY.fields.passwordPlaceholderLogin
            }
            className="pe-11 text-left"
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
