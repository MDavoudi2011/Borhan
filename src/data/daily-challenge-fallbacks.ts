import type { GeneratedCodingChallenge } from "@/engine/practice-schema";

/**
 * Curated fallback pool of Lean 4 coding challenges verified against our
 * symbolic `lean-checker`. Used ONLY if Gemini fails all retries so the daily
 * challenge never goes stale.
 */
export const DAILY_CHALLENGE_FALLBACKS: readonly GeneratedCodingChallenge[] = [
  {
    title: "ضرب در یک و قرینگی تساوی",
    summary: "ساده‌سازی ضرب در یک و بستن تساوی با فرض معکوس.",
    statement:
      "فرض کنید دو عدد طبیعی $a, b \\in \\mathbb{N}$ داده شده‌اند و می‌دانیم $b = a$ برقرار است. ثابت کنید:\n\n$$a \\cdot 1 = b$$",
    difficulty: "easy",
    starter_code:
      "theorem daily_mul_one_symm (a b : Nat) (h : b = a) : a * 1 = b := by\n  sorry",
    solution_code:
      "theorem daily_mul_one_symm (a b : Nat) (h : b = a) : a * 1 = b := by\n  rw [Nat.mul_one]\n  rw [h]",
  },
  {
    title: "حذف صفر در دو سوی جمع",
    summary: "ساده‌سازی جمع دو عبارت شامل صفر به صورت پایه.",
    statement:
      "برای هر دو عدد طبیعی $a, b \\in \\mathbb{N}$ ثابت کنید تساوی زیر برقرار است:\n\n$$(a + 0) + (0 + b) = a + b$$",
    difficulty: "easy",
    starter_code:
      "theorem daily_both_zeros (a b : Nat) : (a + 0) + (0 + b) = a + b := by\n  sorry",
    solution_code:
      "theorem daily_both_zeros (a b : Nat) : (a + 0) + (0 + b) = a + b := by\n  rw [Nat.add_zero, Nat.zero_add]",
  },
  {
    title: "زنجیرهٔ تساوی با صفر",
    summary: "ساده‌سازی جمع با صفر و استفاده از دو فرض تساوی متوالی.",
    statement:
      "فرض کنید سه عدد طبیعی $a, b, c \\in \\mathbb{N}$ با شرط‌های $a = b$ و $b = c$ داده شده‌اند. ثابت کنید:\n\n$$a + 0 = c$$",
    difficulty: "easy",
    starter_code:
      "theorem daily_chain_zero (a b c : Nat) (h1 : a = b) (h2 : b = c) : a + 0 = c := by\n  sorry",
    solution_code:
      "theorem daily_chain_zero (a b c : Nat) (h1 : a = b) (h2 : b = c) : a + 0 = c := by\n  rw [Nat.add_zero, h1, h2]",
  },
  {
    title: "ترکیب دو استلزام منطقی",
    summary: "اثبات تعدی استلزام با معرفی فرض و اعمال دو تابع منطقی.",
    statement:
      "برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ با فرض‌های $P \\to Q$ و $Q \\to R$، ثابت کنید:\n\n$$P \\to R$$",
    difficulty: "medium",
    starter_code:
      "theorem daily_imp_trans (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by\n  sorry",
    solution_code:
      "theorem daily_imp_trans (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by\n  intro hp\n  apply h2\n  apply h1\n  exact hp",
  },
  {
    title: "استخراج مؤلفهٔ دوم عطف",
    summary: "شکستن فرض عطف منطقی و رسیدن مستقیم به گزارهٔ دوم.",
    statement:
      "برای هر دو گزارهٔ منطقی $P$ و $Q$ ثابت کنید از برقراری $P \\land Q$ می‌توان $Q$ را نتیجه گرفت:\n\n$$P \\land Q \\to Q$$",
    difficulty: "easy",
    starter_code:
      "theorem daily_and_right (P Q : Prop) : P ∧ Q → Q := by\n  sorry",
    solution_code:
      "theorem daily_and_right (P Q : Prop) : P ∧ Q → Q := by\n  intro h\n  rcases h with ⟨hp, hq⟩\n  exact hq",
  },
  {
    title: "رسیدن از عطف به فصل",
    summary: "تجزیهٔ عطف منطقی و ساختن شاخهٔ راست فصل.",
    statement:
      "برای هر دو گزارهٔ منطقی $P$ و $Q$ ثابت کنید اگر هر دو گزاره هم‌زمان برقرار باشند، فصل آن‌ها نیز برقرار است:\n\n$$P \\land Q \\to P \\lor Q$$",
    difficulty: "medium",
    starter_code:
      "theorem daily_and_to_or (P Q : Prop) : P ∧ Q → P ∨ Q := by\n  sorry",
    solution_code:
      "theorem daily_and_to_or (P Q : Prop) : P ∧ Q → P ∨ Q := by\n  intro h\n  rcases h with ⟨hp, hq⟩\n  left\n  exact hp",
  },
  {
    title: "جابه‌جایی دو جملهٔ آغازین جمع",
    summary: "ترکیب شرکت‌پذیری و جابه‌جایی برای جابه‌جایی دو جمله در جمع سه‌تایی.",
    statement:
      "برای هر سه عدد طبیعی $a, b, c \\in \\mathbb{N}$ ثابت کنید:\n\n$$a + (b + c) = b + (a + c)$$",
    difficulty: "hard",
    starter_code:
      "theorem daily_add_left_comm (a b c : Nat) : a + (b + c) = b + (a + c) := by\n  sorry",
    solution_code:
      "theorem daily_add_left_comm (a b c : Nat) : a + (b + c) = b + (a + c) := by\n  rw [← Nat.add_assoc]\n  rw [Nat.add_comm a b]\n  rw [Nat.add_assoc]",
  },
  {
    title: "ضرب در صفر و جمع با صفر",
    summary: "ساده‌سازی ترکیب ضرب در صفر و جمع با صفر.",
    statement:
      "برای هر دو عدد طبیعی $a, b \\in \\mathbb{N}$ ثابت کنید:\n\n$$a \\cdot 0 + b = b$$",
    difficulty: "medium",
    starter_code:
      "theorem daily_mul_zero_add (a b : Nat) : a * 0 + b = b := by\n  sorry",
    solution_code:
      "theorem daily_mul_zero_add (a b : Nat) : a * 0 + b = b := by\n  rw [Nat.mul_zero, Nat.zero_add]",
  },
  {
    title: "جابه‌جایی جمع با جملهٔ مرکب",
    summary: "بازنویسی جابه‌جایی جمع روی یک عبارت مرکب.",
    statement:
      "برای هر سه عدد طبیعی $a, b, c \\in \\mathbb{N}$ ثابت کنید:\n\n$$(a + b) + c = c + (a + b)$$",
    difficulty: "expert",
    starter_code:
      "theorem daily_expert_reassoc (a b c : Nat) : (a + b) + c = c + (a + b) := by\n  sorry",
    solution_code:
      "theorem daily_expert_reassoc (a b c : Nat) : (a + b) + c = c + (a + b) := by\n  rw [Nat.add_comm (a + b) c]",
  },
];

