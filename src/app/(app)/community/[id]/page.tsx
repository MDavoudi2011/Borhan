import { Suspense } from "react";
import type { Metadata } from "next";
import { PostDetailView } from "@/components/community/post-detail-view";
import { CommunityDetailSkeleton } from "@/components/ui/page-skeletons";
import { COMMUNITY_COPY } from "@/data/community";

export const metadata: Metadata = {
  title: COMMUNITY_COPY.meta.detailTitle,
  description: COMMUNITY_COPY.meta.feedDescription,
};

type CommunityPostPageProps = {
  params: Promise<{ id: string }>;
};

async function CommunityPostContent({ params }: CommunityPostPageProps) {
  const { id } = await params;
  return <PostDetailView postId={id} />;
}

export default function CommunityPostPage({ params }: CommunityPostPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
          <CommunityDetailSkeleton />
        </main>
      }
    >
      <CommunityPostContent params={params} />
    </Suspense>
  );
}

