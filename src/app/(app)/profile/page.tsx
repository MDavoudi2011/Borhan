import type { Metadata } from "next";
import { ProfileHub } from "@/components/profile/profile-hub";

export const metadata: Metadata = {
  title: "پروفایل | برهان",
  description: "اطلاعات حساب کاربری، پیشرفت یادگیری و تنظیمات در برهان.",
};

export default function ProfilePage() {
  return <ProfileHub />;
}

