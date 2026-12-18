import { Suspense } from "react";
import type { Metadata } from "next";
import { CommunityFeed } from "@/components/community/community-feed";
import { CommunityPageSkeleton } from "@/components/ui/page-skeletons";
import { COMMUNITY_COPY } from "@/data/community";

export const metadata: Metadata = {
  title: COMMUNITY_COPY.meta.feedTitle,
  description: COMMUNITY_COPY.meta.feedDescription,
};

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
          <CommunityPageSkeleton />
        </main>
      }
    >
      <CommunityFeed />
    </Suspense>
  );
}
