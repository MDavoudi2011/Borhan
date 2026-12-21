import { Suspense } from "react";
import type { Metadata } from "next";
import { ProjectWorkspaceView } from "@/components/projects/project-workspace-view";
import { ProjectWorkspaceSkeleton } from "@/components/ui/page-skeletons";
import { PROJECTS_COPY } from "@/data/projects";

export const metadata: Metadata = {
  title: PROJECTS_COPY.meta.detailTitle,
  description: PROJECTS_COPY.meta.directoryDescription,
};

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

async function ProjectPageContent({ params }: ProjectPageProps) {
  const { slug } = await params;
  return <ProjectWorkspaceView slugOrId={slug} />;
}

export default function ProjectPage({ params }: ProjectPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
          <ProjectWorkspaceSkeleton />
        </main>
      }
    >
      <ProjectPageContent params={params} />
    </Suspense>
  );
}
