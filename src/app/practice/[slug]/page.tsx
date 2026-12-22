import { Suspense } from "react";
import type { Metadata } from "next";
import { ExerciseLoader } from "@/components/practice/exercise-loader";
import { WorkspaceSkeleton } from "@/components/practice/workspace-skeleton";

export const metadata: Metadata = {
  title: "تمرین | برهان",
  description: "حل تمرین تعاملی اثبات صوری ریاضی در برهان.",
};

type PracticeExercisePageProps = {
  params: Promise<{ slug: string }>;
};

async function ExercisePageContent({ params }: PracticeExercisePageProps) {
  const { slug } = await params;
  return <ExerciseLoader key={slug} slug={slug} />;
}

export default function PracticeExercisePage({
  params,
}: PracticeExercisePageProps) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <ExercisePageContent params={params} />
    </Suspense>
  );
}

