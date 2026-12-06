import { Suspense } from "react";
import type { Metadata } from "next";
import { PostComposer } from "@/components/community/post-composer";
import { CommunityComposerSkeleton } from "@/components/ui/page-skeletons";
import { COMMUNITY_COPY } from "@/data/community";

export const metadata: Metadata = {
  title: COMMUNITY_COPY.meta.newTitle,
  description: COMMUNITY_COPY.meta.newDescription,
};

export default function NewCommunityPostPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-5 pb-12 sm:px-6 sm:pt-7">
          <CommunityComposerSkeleton />
        </main>
      }
    >
      <PostComposer />
    </Suspense>
  );
}

