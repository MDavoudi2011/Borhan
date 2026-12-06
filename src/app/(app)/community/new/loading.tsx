import { CommunityDetailSkeleton } from "@/components/ui/page-skeletons";

export default function NewCommunityPostLoading() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-5 pb-10 sm:px-6 sm:pt-7">
      <CommunityDetailSkeleton />
    </main>
  );
}

