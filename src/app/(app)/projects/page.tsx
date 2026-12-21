import { Suspense } from "react";
import type { Metadata } from "next";
import { ProjectsDirectory } from "@/components/projects/projects-directory";
import { ProjectsDirectorySkeleton } from "@/components/ui/page-skeletons";
import { PROJECTS_COPY } from "@/data/projects";

export const metadata: Metadata = {
  title: PROJECTS_COPY.meta.directoryTitle,
  description: PROJECTS_COPY.meta.directoryDescription,
};

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
          <ProjectsDirectorySkeleton />
        </main>
      }
    >
      <ProjectsDirectory />
    </Suspense>
  );
}

