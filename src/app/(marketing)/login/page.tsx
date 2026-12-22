import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata: Metadata = {
  title: "ورود | برهان",
  description: "ورود به حساب کاربری در پلتفرم آموزشی برهان.",
  alternates: { canonical: "/login" },
};

export default function LoginPage() {
  return <AuthCard defaultTab="login" />;
}
