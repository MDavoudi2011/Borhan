"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { OnboardingLevelStep } from "@/components/onboarding/onboarding-level-step";
import {
  OnboardingPlacementStep,
  type ResolvedPlacementTarget,
} from "@/components/onboarding/onboarding-placement-step";
import { OnboardingProfileStep } from "@/components/onboarding/onboarding-profile-step";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  ONBOARDING_COPY,
  ONBOARDING_LEVELS,
  PLACEMENT_QUESTIONS,
  type SkillLevelId,
} from "@/data/onboarding";
import { clearAppCachePrefix } from "@/lib/app-cache";
import { toPersianDigits } from "@/lib/format";
import { submitOnboardingProfile } from "@/lib/supabase/onboarding-actions";
import { validateAvatarFile } from "@/lib/supabase/profile-actions";

export interface OnboardingLessonMeta {
  readonly slug: string;
  readonly order: number;
  readonly title: string;
  readonly unitOrder: number;
  readonly unitTitle: string;
}

export interface OnboardingFlowProps {
  playableLessons: readonly OnboardingLessonMeta[];
}

function resolveTarget(
  slug: string | null,
  lessons: readonly OnboardingLessonMeta[]
): ResolvedPlacementTarget {
  const first = lessons[0];
  if (slug) {
    const match = lessons.find((item) => item.slug === slug);
    if (match) {
      return {
        slug: match.slug,
        unitOrder: match.unitOrder,
        unitTitle: match.unitTitle,
        lessonOrder: match.order,
        lessonTitle: match.title,
      };
    }
  }
  return {
    slug: null,
    unitOrder: first?.unitOrder ?? 0,
    unitTitle: first?.unitTitle ?? "آشنایی با دنیای Lean 4",
    lessonOrder: first?.order ?? 1,
    lessonTitle: first?.title ?? "اثبات صوری چیست و چرا Lean 4؟",
  };
}

export function OnboardingFlow({ playableLessons }: OnboardingFlowProps) {
  const router = useRouter();
  const {
    user,
    displayName: authName,
    avatarUrl: authAvatarUrl,
    onboardingCompleted,
    profileLoaded,
    loading: authLoading,
    markOnboardingCompletedLocal,
  } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<SkillLevelId>(1);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarObjectUrl, setAvatarObjectUrl] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    return () => {
      if (avatarObjectUrl) URL.revokeObjectURL(avatarObjectUrl);
    };
  }, [avatarObjectUrl]);

  useEffect(() => {
    if (authLoading || !profileLoaded) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (onboardingCompleted === true) {
      router.replace("/learn");
    }
  }, [authLoading, profileLoaded, user, onboardingCompleted, router]);

  const effectiveName = nameInput ?? authName ?? "";
  const effectiveAvatar = avatarObjectUrl ?? authAvatarUrl;

  const currentLevelConfig = useMemo(
    () =>
      ONBOARDING_LEVELS.find((lvl) => lvl.id === selectedLevel) ??
      ONBOARDING_LEVELS[0],
    [selectedLevel]
  );

  const passTarget = useMemo(
    () => resolveTarget(currentLevelConfig.targetLessonSlug, playableLessons),
    [currentLevelConfig.targetLessonSlug, playableLessons]
  );
  const fallbackTarget = useMemo(
    () => resolveTarget(currentLevelConfig.fallbackLessonSlug, playableLessons),
    [currentLevelConfig.fallbackLessonSlug, playableLessons]
  );

  function handleSelectAvatarFile(file: File): void {
    const err = validateAvatarFile(file);
    if (err) {
      setAvatarError(err);
      return;
    }
    if (avatarObjectUrl) URL.revokeObjectURL(avatarObjectUrl);
    setAvatarError("");
    setAvatarFile(file);
    setAvatarObjectUrl(URL.createObjectURL(file));
  }

  async function finalizeOnboarding(
    finalLevel: SkillLevelId,
    finalSlug: string | null
  ): Promise<void> {
    if (!user || submitting) return;
    setSubmitting(true);
    setSubmitError("");

    const outcome = await submitOnboardingProfile({
      userId: user.id,
      displayName: effectiveName,
      existingAvatarUrl: authAvatarUrl,
      newAvatarFile: avatarFile,
      skillLevel: finalLevel,
      placementLessonSlug: finalSlug,
    });

    if (outcome.error) {
      setSubmitError(outcome.error);
      setSubmitting(false);
      return;
    }

    markOnboardingCompletedLocal({
      displayName: outcome.displayName,
      avatarUrl: outcome.avatarUrl,
      skillLevel: finalLevel,
      placementLessonSlug: finalSlug,
    });
    clearAppCachePrefix("leaderboard:");
    clearAppCachePrefix("practice:");

    router.replace("/learn");
    router.refresh();
  }

  function handleLevelContinue(): void {
    if (selectedLevel === 1) {
      void finalizeOnboarding(1, null);
      return;
    }
    setSubmitError("");
    setStep(3);
  }

  const totalSteps = step === 2 && selectedLevel === 1 ? 2 : 3;
  const progressValue = Math.round((step / totalSteps) * 100);

  if (authLoading || !profileLoaded || !user || onboardingCompleted === true) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4">
        <div className="flex w-full max-w-lg flex-col gap-4">
          <div className="h-8 w-44 animate-pulse rounded-lg bg-muted/60" />
          <div className="h-64 animate-pulse rounded-2xl bg-muted/60" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-2.5 px-4 py-3.5 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-[84px]">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={submitting}
                  onClick={() => {
                    setSubmitError("");
                    setStep((prev) => (prev === 3 ? 2 : 1));
                  }}
                  className="-ms-2 gap-1 px-2 text-xs text-muted-foreground"
                >
                  <ArrowRight aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                  <span>{ONBOARDING_COPY.backLabel}</span>
                </Button>
              ) : null}
            </div>

            <span className="text-xs font-semibold text-muted-foreground">
              {ONBOARDING_COPY.stepPrefix} {toPersianDigits(step)}{" "}
              {ONBOARDING_COPY.stepOf} {toPersianDigits(totalSteps)}
            </span>

            <div className="min-w-[84px]" aria-hidden="true" />
          </div>

          <Progress value={progressValue} aria-label="پیشرفت راه‌اندازی حساب" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-7 sm:px-6 sm:py-10">
        {step === 1 ? (
          <OnboardingProfileStep
            displayName={effectiveName}
            avatarPreviewUrl={effectiveAvatar}
            avatarError={avatarError}
            onDisplayNameChange={(val) => setNameInput(val)}
            onSelectAvatarFile={handleSelectAvatarFile}
            onContinue={() => setStep(2)}
          />
        ) : step === 2 ? (
          <OnboardingLevelStep
            selectedLevel={selectedLevel}
            submitting={submitting}
            errorMessage={submitError}
            onSelectLevel={(lvl) => {
              setSelectedLevel(lvl);
              setSubmitError("");
            }}
            onContinue={handleLevelContinue}
          />
        ) : (
          <OnboardingPlacementStep
            key={selectedLevel}
            question={PLACEMENT_QUESTIONS[selectedLevel as Exclude<SkillLevelId, 1>]}
            passTarget={passTarget}
            fallbackTarget={fallbackTarget}
            submitting={submitting}
            errorMessage={submitError}
            onFinish={(passed) => {
              const level = passed
                ? selectedLevel
                : currentLevelConfig.fallbackSkillLevel;
              const slug = passed ? passTarget.slug : fallbackTarget.slug;
              void finalizeOnboarding(level, slug);
            }}
          />
        )}
      </main>
    </div>
  );
}
