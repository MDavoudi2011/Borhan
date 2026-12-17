import { AUTH_COPY } from "@/data/auth";
import { mapSupabaseAuthError } from "@/lib/supabase/auth-errors";
import { createClient } from "@/lib/supabase/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type EmailAuthOutcome =
  | { readonly kind: "authenticated"; readonly needsOnboarding: boolean }
  | { readonly kind: "require_otp"; readonly email: string }
  | {
      readonly kind: "error";
      readonly message: string;
      readonly isUnconfirmedEmail?: boolean;
    };

export function validateEmailPassword(
  mode: "login" | "signup",
  email: string,
  password: string
): string | null {
  const trimmedEmail = email.trim();
  if (!trimmedEmail) return AUTH_COPY.validation.emailRequired;
  if (!EMAIL_PATTERN.test(trimmedEmail)) return AUTH_COPY.validation.emailInvalid;
  if (!password) return AUTH_COPY.validation.passwordRequired;
  if (mode === "signup" && password.length < 8) {
    return AUTH_COPY.validation.passwordTooShort;
  }
  return null;
}

export async function submitEmailAuth(params: {
  mode: "login" | "signup";
  email: string;
  password: string;
  displayName?: string;
  nextPath?: string;
}): Promise<EmailAuthOutcome> {
  const trimmedEmail = params.email.trim();
  const validationError = validateEmailPassword(
    params.mode,
    trimmedEmail,
    params.password
  );
  if (validationError) {
    return { kind: "error", message: validationError };
  }

  try {
    const supabase = createClient();

    if (params.mode === "login") {
      const { data: signInData, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: params.password,
      });

      if (error) {
        const mapped = mapSupabaseAuthError(error.message);
        return {
          kind: "error",
          message: mapped.message,
          isUnconfirmedEmail: mapped.isUnconfirmedEmail,
        };
      }

      let needsOnboarding = false;
      if (signInData.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", signInData.user.id)
          .maybeSingle();
        needsOnboarding = profile?.onboarding_completed !== true;
      }

      return { kind: "authenticated", needsOnboarding };
    }

    const trimmedName = params.displayName?.trim();
    const safeNext =
      params.nextPath &&
      params.nextPath.startsWith("/") &&
      !params.nextPath.startsWith("//")
        ? params.nextPath
        : "/learn";
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password: params.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
        data: trimmedName ? { full_name: trimmedName } : undefined,
      },
    });

    if (error) {
      return {
        kind: "error",
        message: mapSupabaseAuthError(error.message).message,
      };
    }

    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return { kind: "error", message: AUTH_COPY.alreadyRegisteredError };
    }

    if (data.session) {
      return { kind: "authenticated", needsOnboarding: true };
    }

    return { kind: "require_otp", email: trimmedEmail };
  } catch {
    return { kind: "error", message: mapSupabaseAuthError(null).message };
  }
}

export async function verifySignupOtp(
  email: string,
  token: string
): Promise<string | null> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "signup",
    });
    return error ? mapSupabaseAuthError(error.message).message : null;
  } catch {
    return mapSupabaseAuthError(null).message;
  }
}

export async function resendSignupOtp(email: string): Promise<string | null> {
  try {
    const supabase = createClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/learn`,
      },
    });
    return error ? mapSupabaseAuthError(error.message).message : null;
  } catch {
    return mapSupabaseAuthError(null).message;
  }
}

export async function requestPasswordReset(email: string): Promise<string | null> {
  const trimmed = email.trim();
  if (!trimmed) return AUTH_COPY.validation.emailRequired;
  if (!EMAIL_PATTERN.test(trimmed)) return AUTH_COPY.validation.emailInvalid;

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    return error ? mapSupabaseAuthError(error.message).message : null;
  } catch {
    return mapSupabaseAuthError(null).message;
  }
}

