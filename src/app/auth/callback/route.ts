import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "email",
  "magiclink",
  "recovery",
  "invite",
  "email_change",
]);

function resolveSafeRedirectUrl(nextParam: string | null, origin: string): string {
  const fallback = `${origin}/learn`;
  if (
    !nextParam ||
    !nextParam.startsWith("/") ||
    nextParam.startsWith("//") ||
    nextParam.includes("\\") ||
    /[\r\n]/.test(nextParam)
  ) {
    return fallback;
  }

  try {
    const resolved = new URL(nextParam, origin);
    return resolved.origin === origin ? resolved.toString() : fallback;
  } catch {
    return fallback;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const redirectTarget = resolveSafeRedirectUrl(searchParams.get("next"), origin);

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(redirectTarget);
    }
  } else if (
    tokenHash &&
    rawType &&
    ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)
  ) {
    const { error } = await supabase.auth.verifyOtp({
      type: rawType as EmailOtpType,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(redirectTarget);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
