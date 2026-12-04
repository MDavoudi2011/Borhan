import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonPlayer } from "@/app/learn/[slug]/_components/lesson-player";
import {
  getPlayableLessonSlugs,
  getPublishedLessonWithNext,
} from "@/lib/curriculum";

type LessonPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const slugs = await getPlayableLessonSlugs();
  return slugs.length > 0
    ? slugs.map((slug) => ({ slug }))
    : [{ slug: "intro-rfl-rw" }];
}

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublishedLessonWithNext(slug);

  if (!data) {
    return { title: "درس یافت نشد | برهان" };
  }

  return {
    title: `${data.lesson.title} | برهان`,
    description: data.lesson.summary,
  };
}

async function LessonPageContent({ params }: LessonPageProps) {
  const { slug } = await params;
  const data = await getPublishedLessonWithNext(slug);

  if (!data) {
    notFound();
  }

  return <LessonPlayer lesson={data.lesson} nextLesson={data.nextLesson} />;
}

export default function LessonPage({ params }: LessonPageProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="flex min-h-dvh flex-col bg-background"
        >
          <div className="h-[68px] border-b border-border bg-card" />
          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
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
