import { LeaderboardPageSkeleton } from "@/components/ui/page-skeletons";

export default function LeaderboardLoading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <LeaderboardPageSkeleton />
    </main>
  );
}
