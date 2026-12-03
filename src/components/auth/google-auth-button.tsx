"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AUTH_COPY } from "@/data/auth";
import { mapSupabaseAuthError } from "@/lib/supabase/auth-errors";
import { createClient } from "@/lib/supabase/client";

export interface GoogleAuthButtonProps {
  disabled?: boolean;
  onError: (message: string) => void;
}

export function GoogleAuthButton({ disabled, onError }: GoogleAuthButtonProps) {
  const [submitting, setSubmitting] = useState(false);

  async function handleGoogleLogin(): Promise<void> {
    setSubmitting(true);
    onError("");

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/learn`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });

      if (error) {
        onError(mapSupabaseAuthError(error.message).message);
        setSubmitting(false);
      }
    } catch {
      onError(mapSupabaseAuthError(null).message);
      setSubmitting(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={disabled || submitting}
      onClick={handleGoogleLogin}
      className="w-full gap-2.5"
    >
      {submitting ? (
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4 shrink-0 fill-current"
        >
          <path d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.38-1.46 4.05-5.27 4.05-3.17 0-5.76-2.63-5.76-5.88s2.59-5.88 5.76-5.88c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.78 3.85 14.68 3 12.17 3 7.1 3 3 7.11 3 12.25s4.1 9.25 9.17 9.25c5.3 0 8.81-3.73 8.81-8.98 0-.6-.06-1.06-.15-1.42z" />
        </svg>
      )}
      <span>
        {submitting ? AUTH_COPY.google.loadingLabel : AUTH_COPY.google.label}
      </span>
    </Button>
  );
}

