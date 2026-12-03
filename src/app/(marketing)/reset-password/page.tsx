import type { Metadata } from "next";
import { ResetPasswordCard } from "@/components/auth/reset-password-card";

export const metadata: Metadata = {
  title: "تعیین رمز عبور جدید | برهان",
  description: "ثبت رمز عبور جدید برای حساب کاربری برهان.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordCard />;
}

