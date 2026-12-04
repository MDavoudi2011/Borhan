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

export default async function OnboardingPage() {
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

