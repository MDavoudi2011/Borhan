import { z } from "zod";
import { FORUM_TAG_SLUGS } from "@/data/community";
import { checkLeanProof } from "@/engine/lean-checker";
import { toPersianDigits } from "@/lib/format";
import type { ForumTagSlug } from "@/lib/supabase/types";

const SLUG_RE = /^[a-z0-9-]{2,80}$/;

const curatedTagEnum = z.enum(
  FORUM_TAG_SLUGS as [ForumTagSlug, ...ForumTagSlug[]]
);

export const forumPostTypeSchema = z.enum(["question", "theorem", "discussion"]);

export const createPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(6, "عنوان باید دست‌کم ۶ کاراکتر باشد.")
    .max(140, "عنوان نباید بیشتر از ۱۴۰ کاراکتر باشد."),
  body: z
    .string()
    .trim()
    .min(10, "متن توضیحات باید دست‌کم ۱۰ کاراکتر باشد.")
    .max(12000, "متن توضیحات بیش از حد طولانی است."),
  leanCode: z
    .string()
    .max(8000, "کد Lean 4 نباید بیشتر از ۸۰۰۰ کاراکتر باشد.")
    .nullable()
    .optional(),
  postType: forumPostTypeSchema.default("question"),
  tags: z
    .array(curatedTagEnum)
    .min(1, "دست‌کم یک برچسب انتخاب کنید.")
    .max(3, "حداکثر ۳ برچسب می‌توانید انتخاب کنید."),
  linkedLessonSlug: z
    .string()
    .trim()
    .regex(SLUG_RE)
    .nullable()
    .optional(),
  linkedExerciseSlug: z
    .string()
    .trim()
    .regex(SLUG_RE)
    .nullable()
    .optional(),
  linkedProjectId: z.string().uuid().nullable().optional(),
});

export const updatePostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(6, "عنوان باید دست‌کم ۶ کاراکتر باشد.")
    .max(140, "عنوان نباید بیشتر از ۱۴۰ کاراکتر باشد."),
  body: z
    .string()
    .trim()
    .min(10, "متن توضیحات باید دست‌کم ۱۰ کاراکتر باشد.")
    .max(12000, "متن توضیحات بیش از حد طولانی است."),
  leanCode: z
    .string()
    .max(8000, "کد Lean 4 نباید بیشتر از ۸۰۰۰ کاراکتر باشد.")
    .nullable()
    .optional(),
  postType: forumPostTypeSchema,
  tags: z
    .array(curatedTagEnum)
    .min(1, "دست‌کم یک برچسب انتخاب کنید.")
    .max(3, "حداکثر ۳ برچسب می‌توانید انتخاب کنید."),
});

export const createAnswerSchema = z.object({
  postId: z.string().uuid("شناسهٔ گفتگو نامعتبر است."),
  body: z
    .string()
    .trim()
    .min(4, "متن پاسخ باید دست‌کم ۴ کاراکتر باشد.")
    .max(12000, "متن پاسخ بیش از حد طولانی است."),
  leanCode: z
    .string()
    .max(8000, "کد Lean 4 نباید بیشتر از ۸۰۰۰ کاراکتر باشد.")
    .nullable()
    .optional(),
});

export const updateAnswerSchema = z.object({
  body: z
    .string()
    .trim()
    .min(4, "متن پاسخ باید دست‌کم ۴ کاراکتر باشد.")
    .max(12000, "متن پاسخ بیش از حد طولانی است."),
  leanCode: z
    .string()
    .max(8000, "کد Lean 4 نباید بیشتر از ۸۰۰۰ کاراکتر باشد.")
    .nullable()
    .optional(),
});

export const createReportSchema = z.object({
  targetType: z.enum(["post", "answer"]),
  targetId: z.string().uuid("شناسهٔ هدف نامعتبر است."),
  reason: z
    .string()
    .trim()
    .min(3, "لطفاً علت گزارش را مشخص کنید.")
    .max(500, "متن گزارش بیش از حد طولانی است."),
});

export function sanitizeLeanCode(raw?: string | null): string | null {
  if (!raw) return null;
  const normalized = raw.replace(/\r\n/g, "\n").trimEnd();
  if (!normalized.trim()) return null;
  return normalized;
}

export function verifyForumLeanProof(leanCode: string | null): boolean {
  if (!leanCode || !leanCode.trim()) return false;
  const result = checkLeanProof(leanCode);
  return Boolean(result.ok && result.accomplished);
}

const shortPersianDateFormatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatRelativePersianTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  const ts = date.getTime();
  if (Number.isNaN(ts)) return "";

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "هم‌اکنون";

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toPersianDigits(diffMin)} دقیقه پیش`;

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toPersianDigits(diffHour)} ساعت پیش`;

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${toPersianDigits(diffDay)} روز پیش`;

  return shortPersianDateFormatter.format(date);
}

export function isValidSlug(value: string | null | undefined): value is string {
  return Boolean(value && SLUG_RE.test(value.trim()));
}

