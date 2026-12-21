import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicProfileView } from "@/components/profile/public-profile-view";
import { PROJECTS_COPY } from "@/data/projects";

export const metadata: Metadata = {
  title: PROJECTS_COPY.publicProfile.metaTitle,
  description: PROJECTS_COPY.publicProfile.metaDescription,
};

type PublicProfilePageProps = {
  params: Promise<{ id: string }>;
};

async function PublicProfileContent({ params }: PublicProfilePageProps) {
  const { id } = await params;
  return <PublicProfileView userId={id} />;
}

export default function PublicProfilePage({ params }: PublicProfilePageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[296px_minmax(0,1fr)]">
            <div className="h-[340px] animate-pulse rounded-2xl border border-border bg-card" />
            <div className="flex flex-col gap-4">
              <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
              <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
            </div>
          </div>
        </main>
      }
    >
      <PublicProfileContent params={params} />
    </Suspense>
  );
}

