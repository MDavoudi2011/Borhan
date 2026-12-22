import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonPlayer } from "@/app/learn/[slug]/_components/lesson-player";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import {
  getPlayableLessonSlugs,
  getPublishedLessonResult,
} from "@/lib/curriculum";

type LessonPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublishedLessonResult(slug);

  if (result.status === "error") {
    return { title: "خطا در بارگذاری درس | برهان" };
  }

  if (result.status === "not-found") {
    return { title: "درس یافت نشد | برهان" };
  }

  return {
    title: `${result.data.lesson.title} | برهان`,
    description: result.data.lesson.summary,
  };
}

async function LessonPageContent({ params }: LessonPageProps) {
  const { slug } = await params;
  const [result, playableSlugs] = await Promise.all([
    getPublishedLessonResult(slug),
    getPlayableLessonSlugs(),
  ]);

  if (result.status === "error") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-4xl items-center justify-center px-4 py-10 sm:px-6">
        <RetryErrorCard
          title="بارگذاری درس ناموفق بود"
          description="اتصال به سرور با اختلال مواجه شد. دوباره تلاش کنید یا به مسیر یادگیری برگردید."
          backHref="/learn"
          backLabel="مسیر یادگیری"
        />
      </main>
    );
  }

  if (result.status === "not-found") {
    notFound();
  }

  return (
    <LessonPlayer
      key={result.data.lesson.id}
      lesson={result.data.lesson}
      nextLesson={result.data.nextLesson}
      playableSlugs={playableSlugs}
    />
  );
}

export default function LessonPage({ params }: LessonPageProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="flex min-h-dvh flex-col bg-background"
        >
          <div className="h-[60px] border-b border-border bg-card" />
          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-3.5 py-4 sm:px-6 sm:py-8">
            <div className="h-7 w-1/3 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
            <div className="h-56 w-full animate-pulse rounded-xl border border-border bg-card" />
          </div>
        </div>
      }
    >
      <LessonPageContent params={params} />
    </Suspense>
  );
}
