import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonPlayer } from "@/app/learn/[slug]/_components/lesson-player";
import { getAllLessonSlugs, getLessonBySlug, getNextLesson } from "@/content";

type LessonPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams(): Array<{ slug: string }> {
  return getAllLessonSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: LessonPageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);

  if (!lesson) {
    return { title: "درس یافت نشد | برهان" };
  }

  return {
    title: `${lesson.title} | برهان`,
    description: lesson.summary,
  };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { slug } = await params;
  const lesson = getLessonBySlug(slug);

  if (!lesson) {
    notFound();
  }

  const next = getNextLesson(lesson.slug);
  const nextLesson = next ? { slug: next.slug, title: next.title } : null;

  return <LessonPlayer lesson={lesson} nextLesson={nextLesson} />;
}
