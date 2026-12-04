import type { Metadata } from "next";
import { ProfileHub } from "@/components/profile/profile-hub";
import { getPublishedCurriculum } from "@/lib/curriculum";

export const metadata: Metadata = {
  title: "پروفایل | برهان",
  description: "اطلاعات حساب کاربری، پیشرفت یادگیری و تنظیمات در برهان.",
};

export default async function ProfilePage() {
  const { playableSlugs, totalPlayableCount } = await getPublishedCurriculum();

  return (
    <ProfileHub
      playableSlugs={playableSlugs}
      totalPlayableCount={totalPlayableCount}
    />
  );
}
