"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AuthEmailForm } from "@/components/auth/auth-email-form";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthShowcasePanel } from "@/components/auth/auth-showcase-panel";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { OtpVerificationStep } from "@/components/auth/otp-verification-step";
import { AUTH_COPY } from "@/data/auth";
import { cn } from "@/lib/utils";

export interface AuthCardProps {
  defaultTab: "login" | "signup";
}

function subscribeNoop(): () => void {
  return () => {};
}

function getCallbackErrorFlag(): boolean {
  if (typeof window === "undefined") return false;
  return (
    new URLSearchParams(window.location.search).get("error") ===
    "auth_callback_failed"
  );
}

export function AuthCard({ defaultTab }: AuthCardProps) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const hasCallbackError = useSyncExternalStore(
    subscribeNoop,
    getCallbackErrorFlag,
    () => false
  );
  const [activeTab, setActiveTab] = useState<"login" | "signup">(defaultTab);
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [lastEmail, setLastEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [dismissedCallbackError, setDismissedCallbackError] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/learn");
    }
  }, [loading, user, router]);

  function handleTabChange(nextTab: "login" | "signup"): void {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setErrorMessage("");
    setDismissedCallbackError(true);
    window.history.replaceState(
      null,
      "",
      nextTab === "login" ? "/login" : "/signup"
    );
  }

  function handleSetError(message: string): void {
    setDismissedCallbackError(true);
    setErrorMessage(message);
  }

  function handleRequireOtp(email: string): void {
    setLastEmail(email);
    setErrorMessage("");
    setDismissedCallbackError(true);
    setOtpEmail(email);
  }

  function handleEditEmail(): void {
    setOtpEmail(null);
    setActiveTab("signup");
    setErrorMessage("");
  }

  const isLogin = activeTab === "login";
  const displayedError =
    errorMessage ||
    (hasCallbackError && !dismissedCallbackError ? AUTH_COPY.callbackError : "");

  return (
    <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12 lg:max-w-4xl">
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-12">
        <AuthShowcasePanel />

        <div className="flex min-w-0 flex-col justify-center gap-5 p-5 sm:p-8 lg:col-span-7 lg:p-10">
          {otpEmail ? (
            <OtpVerificationStep email={otpEmail} onEditEmail={handleEditEmail} />
          ) : (
            <>
              <h1 className="text-xl font-bold text-foreground sm:text-2xl">
                {isLogin
                  ? AUTH_COPY.headings.loginTitle
                  : AUTH_COPY.headings.signupTitle}
              </h1>

              <div
                role="tablist"
                aria-label={AUTH_COPY.tabs.ariaLabel}
                className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/70 p-1"
              >
                {(["login", "signup"] as const).map((tab) => {
                  const selected = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleTabChange(tab)}
                      className={cn(
                        "min-h-[44px] rounded-lg text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected
                          ? "bg-card text-primary shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {tab === "login"
                        ? AUTH_COPY.tabs.login
                        : AUTH_COPY.tabs.signup}
                    </button>
                  );
                })}
              </div>

              {displayedError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs leading-relaxed text-destructive-foreground"
                >
                  {displayedError}
                </div>
              ) : null}

              <AuthEmailForm
                key={activeTab}
                mode={activeTab}
                initialEmail={lastEmail}
                onError={handleSetError}
                onRequireOtp={handleRequireOtp}
              />

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-muted-foreground">
                  {AUTH_COPY.google.divider}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <GoogleAuthButton onError={handleSetError} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
