import type { Metadata } from "next";
import { ForgotPasswordCard } from "@/components/auth/forgot-password-card";

export const metadata: Metadata = {
  title: "بازیابی رمز عبور | برهان",
  description: "درخواست لینک تغییر رمز عبور حساب کاربری در برهان.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordCard />;
}

