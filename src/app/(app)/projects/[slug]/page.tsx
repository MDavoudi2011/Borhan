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
        <div className="flex flex-1 flex-col">
          <ProjectWorkspaceSkeleton />
        </div>
      }
    >
      <ProjectPageContent params={params} />
    </Suspense>
  );
}

