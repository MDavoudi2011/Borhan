import { Suspense } from "react";
import type { Metadata } from "next";
import { ExerciseLoader } from "@/components/practice/exercise-loader";

export const metadata: Metadata = {
  title: "تمرین | برهان",
  description: "حل تمرین تعاملی اثبات صوری ریاضی در برهان.",
};

type PracticeExercisePageProps = {
  params: Promise<{ slug: string }>;
};

async function ExercisePageContent({ params }: PracticeExercisePageProps) {
  const { slug } = await params;
  return <ExerciseLoader slug={slug} />;
}

export default function PracticeExercisePage({
  params,
}: PracticeExercisePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-5 px-4 py-8 sm:px-6">
          <div className="h-12 animate-pulse rounded-xl bg-card" />
          <div className="h-64 animate-pulse rounded-2xl bg-card" />
        </div>
      }
    >
      <ExercisePageContent params={params} />
    </Suspense>
  );
}

