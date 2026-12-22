import { Suspense } from "react";
import type { Metadata } from "next";
import {
  OnboardingFlow,
  type OnboardingLessonMeta,
} from "@/components/onboarding/onboarding-flow";
import { ONBOARDING_COPY } from "@/data/onboarding";
import { getPublishedCurriculum } from "@/lib/curriculum";

export const metadata: Metadata = {
  title: ONBOARDING_COPY.pageTitle,
  description: ONBOARDING_COPY.pageDescription,
  robots: { index: false, follow: false },
};

async function OnboardingContent() {
  const { units } = await getPublishedCurriculum();

  const playableLessons: OnboardingLessonMeta[] = units.flatMap((unit) =>
    unit.comingSoon
      ? []
      : unit.lessons
          .filter((lesson) => !lesson.comingSoon)
          .map((lesson) => ({
            slug: lesson.slug,
            order: lesson.order,
            title: lesson.title,
            unitOrder: unit.order,
            unitTitle: unit.title,
          }))
  );

  return <OnboardingFlow playableLessons={playableLessons} />;
}

function OnboardingFallback() {
  return (
    <div
      aria-busy="true"
      className="flex min-h-dvh flex-col items-center justify-center bg-background px-4"
    >
      <div className="flex w-full max-w-2xl flex-col gap-4">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-muted/60" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted/60" />
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<OnboardingFallback />}>
      <OnboardingContent />
    </Suspense>
  );
}
