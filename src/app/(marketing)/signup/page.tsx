import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = {
  title: "ثبت‌نام | برهان",
  description: "ساخت حساب کاربری جدید در پلتفرم آموزشی برهان.",
  alternates: { canonical: "/signup" },
};

export default function SignupPage() {
  return <AuthCard defaultTab="signup" />;
}
