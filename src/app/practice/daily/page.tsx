import type { Metadata } from "next";
import { DailyChallengeLoader } from "@/components/practice/daily-challenge-loader";

export const metadata: Metadata = {
  title: "چالش روز | برهان",
  description: "حل چالش روزانهٔ اثبات صوری ریاضی در برهان.",
};

export default function DailyChallengePage() {
  return <DailyChallengeLoader />;
}

