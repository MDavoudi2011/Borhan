import { Suspense } from "react";
import type { Metadata } from "next";
import { ProjectNewForm } from "@/components/projects/project-new-form";
import { PROJECTS_COPY } from "@/data/projects";

export const metadata: Metadata = {
  title: PROJECTS_COPY.meta.newTitle,
  description: PROJECTS_COPY.meta.newDescription,
};

export default function NewProjectPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-6 pb-14 sm:px-6 sm:pt-8">
          <div className="h-6 w-40 animate-pulse rounded bg-muted/60" />
          <div className="h-[460px] animate-pulse rounded-2xl border border-border bg-card" />
        </main>
      }
    >
      <ProjectNewForm />
    </Suspense>
  );
}

