import { CommunityComposerSkeleton } from "@/components/ui/page-skeletons";

export default function NewCommunityPostLoading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-5 pb-12 sm:px-6 sm:pt-7">
      <CommunityComposerSkeleton />
    </main>
  );
}
