"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AuthEmailForm } from "@/components/auth/auth-email-form";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthShowcasePanel } from "@/components/auth/auth-showcase-panel";
import { ForgotPasswordStep } from "@/components/auth/forgot-password-step";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { OtpVerificationStep } from "@/components/auth/otp-verification-step";
import { AUTH_COPY } from "@/data/auth";
import { cn } from "@/lib/utils";

export interface AuthCardProps {
  defaultTab: "login" | "signup";
}

type AuthStep = "form" | "otp" | "forgot";

function subscribeNoop(): () => void {
  return () => {};
}

function readQueryFlag(key: string, expected: string): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get(key) === expected;
}

function readSafeNextPath(): string {
  if (typeof window === "undefined") return "/learn";
  const raw = new URLSearchParams(window.location.search).get("next")?.trim();
  if (
    raw &&
    raw.startsWith("/") &&
    !raw.startsWith("//") &&
    !raw.includes("\\")
  ) {
    return raw;
  }
  return "/learn";
}

function buildAuthPathWithNext(basePath: string, nextPath: string): string {
  if (nextPath === "/learn") return basePath;
  return `${basePath}?next=${encodeURIComponent(nextPath)}`;
}

export function AuthCard({ defaultTab }: AuthCardProps) {
  const router = useRouter();
  const { user, loading, onboardingCompleted, profileLoaded } = useAuth();
  const nextPath = useSyncExternalStore(
    subscribeNoop,
    readSafeNextPath,
    () => "/learn"
  );
  const hasCallbackError = useSyncExternalStore(
    subscribeNoop,
    () => readQueryFlag("error", "auth_callback_failed"),
    () => false
  );
  const startsOnForgot = useSyncExternalStore(
    subscribeNoop,
    () => readQueryFlag("view", "forgot"),
    () => false
  );

  const [activeTab, setActiveTab] = useState<"login" | "signup">(defaultTab);
  const [step, setStep] = useState<AuthStep | null>(null);
  const [lastEmail, setLastEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [dismissedCallbackError, setDismissedCallbackError] = useState(false);

  const effectiveStep: AuthStep = step ?? (startsOnForgot ? "forgot" : "form");

  useEffect(() => {
    if (!loading && user && profileLoaded) {
      router.replace(
        onboardingCompleted === false ? "/onboarding" : nextPath
      );
    }
  }, [loading, user, profileLoaded, onboardingCompleted, nextPath, router]);

  function handleTabChange(nextTab: "login" | "signup"): void {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setStep("form");
    setErrorMessage("");
    setDismissedCallbackError(true);
    window.history.replaceState(
      null,
      "",
      buildAuthPathWithNext(nextTab === "login" ? "/login" : "/signup", nextPath)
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
    setStep("otp");
  }

  function handleForgotPassword(email: string): void {
    setLastEmail(email);
    setErrorMessage("");
    setDismissedCallbackError(true);
    setStep("forgot");
  }

  function handleBackToLogin(): void {
    setActiveTab("login");
    setStep("form");
    setErrorMessage("");
    window.history.replaceState(
      null,
      "",
      buildAuthPathWithNext("/login", nextPath)
    );
  }

  function handleEditEmail(): void {
    setActiveTab("signup");
    setStep("form");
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
          {effectiveStep === "otp" ? (
            <OtpVerificationStep
              email={lastEmail}
              onEditEmail={handleEditEmail}
            />
          ) : effectiveStep === "forgot" ? (
            <ForgotPasswordStep
              initialEmail={lastEmail}
              onBackToLogin={handleBackToLogin}
            />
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
                nextPath={nextPath}
                onError={handleSetError}
                onRequireOtp={handleRequireOtp}
                onForgotPassword={handleForgotPassword}
              />

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-muted-foreground">
                  {AUTH_COPY.google.divider}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <GoogleAuthButton nextPath={nextPath} onError={handleSetError} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
