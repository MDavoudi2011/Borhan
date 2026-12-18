import { CommunityDetailSkeleton } from "@/components/ui/page-skeletons";

export default function CommunityPostLoading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
      <CommunityDetailSkeleton />
    </main>
  );
}

