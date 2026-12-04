import { LeaderboardPageSkeleton } from "@/components/ui/page-skeletons";

export default function LeaderboardLoading() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-6 pb-8 sm:px-6">
      <LeaderboardPageSkeleton />
    </main>
  );
}

