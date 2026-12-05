"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";

export function OnboardingGuard() {
  const router = useRouter();
  const { user, loading, verified, profileLoaded, onboardingCompleted } =
    useAuth();

  useEffect(() => {
    if (
      !loading &&
      verified &&
      profileLoaded &&
      user &&
      onboardingCompleted === false
    ) {
      router.replace("/onboarding");
    }
  }, [loading, verified, profileLoaded, user, onboardingCompleted, router]);

  return null;
}

