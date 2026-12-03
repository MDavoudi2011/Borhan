"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { OtpCodeInput } from "@/components/auth/otp-code-input";
import { Button } from "@/components/ui/button";
import { AUTH_COPY } from "@/data/auth";
import { toPersianDigits } from "@/lib/format";
import { resendSignupOtp, verifySignupOtp } from "@/lib/supabase/auth-actions";

const RESEND_COOLDOWN_SECONDS = 60;

export interface OtpVerificationStepProps {
  email: string;
  onEditEmail: () => void;
}

export function OtpVerificationStep({
  email,
  onEditEmail,
}: OtpVerificationStepProps) {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function handleOtpChange(nextValue: string): void {
    setToken(nextValue);
    if (errorMessage) setErrorMessage("");
  }

  async function handleVerify(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (token.length !== 6) {
      setErrorMessage(AUTH_COPY.validation.otpIncomplete);
      return;
    }

    setVerifying(true);
    setErrorMessage("");
    setInfoMessage("");

    const error = await verifySignupOtp(email, token);
    if (error) {
      setErrorMessage(error);
      setVerifying(false);
      return;
    }

    router.replace("/learn");
    router.refresh();
  }

  async function handleResend(): Promise<void> {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setErrorMessage("");
    setInfoMessage("");

    const error = await resendSignupOtp(email);
    setResending(false);
    if (error) {
      setErrorMessage(error);
      return;
    }

    setCooldown(RESEND_COOLDOWN_SECONDS);
    setInfoMessage(AUTH_COPY.otp.resendSuccess);
  }

  return (
    <form onSubmit={handleVerify} className="animate-step-enter flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          {AUTH_COPY.otp.title}
        </h1>
        <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {AUTH_COPY.otp.subtitlePrefix}{" "}
          <span
            dir="ltr"
            className="inline-block font-mono font-medium text-foreground [unicode-bidi:isolate]"
          >
            {email}
          </span>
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

      {infoMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success-border bg-success-surface px-3.5 py-2.5 text-xs leading-relaxed text-success-foreground"
        >
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
          <span>{infoMessage}</span>
        </div>
      ) : null}

      <OtpCodeInput
        value={token}
        onChange={handleOtpChange}
        ariaLabel={AUTH_COPY.otp.inputGroupAria}
        disabled={verifying}
      />

      <Button type="submit" disabled={verifying} className="w-full">
        {verifying ? (
          <>
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            <span>{AUTH_COPY.otp.verifyLoading}</span>
          </>
        ) : (
          AUTH_COPY.otp.verifySubmit
        )}
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={cooldown > 0 || resending}
          onClick={handleResend}
          className="px-2 text-xs tabular-nums"
        >
          {resending
            ? AUTH_COPY.otp.resendLoading
            : cooldown > 0
              ? `${AUTH_COPY.otp.countdownPrefix} ${toPersianDigits(cooldown)} ${AUTH_COPY.otp.countdownSuffix}`
              : AUTH_COPY.otp.resendButton}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onEditEmail}
          className="gap-1.5 px-2 text-xs text-muted-foreground"
        >
          <ArrowRight aria-hidden="true" className="size-3.5" />
          <span>{AUTH_COPY.otp.editEmailButton}</span>
        </Button>
      </div>
    </form>
  );
}
