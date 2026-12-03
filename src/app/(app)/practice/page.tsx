import type { Metadata } from "next";
import { PracticeHub } from "@/components/practice/practice-hub";

export const metadata: Metadata = {
  title: "تمرین | برهان",
  description: "چالش روزانه و بانک تمرین‌های اثبات صوری ریاضی در برهان.",
};

export default function PracticePage() {
  return <PracticeHub />;
}

