import type { Metadata } from "next";
import { LeaderboardView } from "@/components/leaderboard/leaderboard-view";

export const metadata: Metadata = {
  title: "رتبه‌بندی | برهان",
  description: "رتبه‌بندی زبان‌آموزان برهان بر اساس امتیاز و استمرار یادگیری.",
};

export default function LeaderboardPage() {
  return <LeaderboardView />;
}

