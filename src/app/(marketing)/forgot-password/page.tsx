import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "بازیابی رمز عبور | برهان",
  description: "بازیابی رمز عبور حساب کاربری در پلتفرم برهان.",
};

export default function ForgotPasswordRedirectPage() {
  redirect("/login?view=forgot");
}
