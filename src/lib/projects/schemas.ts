import { z } from "zod";
import type { ProjectTagSlug } from "@/lib/supabase/types";

export const PROJECT_TAG_SLUGS: readonly ProjectTagSlug[] = [
  "number-theory",
  "logic",
  "algebra",
  "induction",
  "combinatorics",
  "analysis",
  "algorithms",
  "sandbox",
] as const;

export const MAX_PROJECT_FILES = 8;
export const MAX_PROJECT_FILE_BYTES = 16_384;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE_NAME_RE = /^[A-Za-z0-9_][A-Za-z0-9_.-]*\.lean$/;

const projectTagEnum = z.enum(
  PROJECT_TAG_SLUGS as [ProjectTagSlug, ...ProjectTagSlug[]]
);

export const projectVisibilitySchema = z.enum(["public", "private"]);

export const projectTemplateIdSchema = z.enum([
  "empty",
  "math-theorem",
  "multi-file",
  "nat-induction",
]);

export const projectFileNameSchema = z
  .string()
  .trim()
  .min(6, "نام فایل باید دست‌کم ۶ کاراکتر باشد و با .lean تمام شود.")
  .max(40, "نام فایل نباید بیشتر از ۴۰ کاراکتر باشد.")
  .regex(
    FILE_NAME_RE,
    "نام فایل باید فقط شامل حروف انگلیسی، عدد، خط زیر یا نقطه باشد و با .lean پایان یابد."
  );

export const projectFileInputSchema = z.object({
  id: z.string().optional(),
  name: projectFileNameSchema,
  content: z
    .string()
    .max(MAX_PROJECT_FILE_BYTES, "حجم هر فایل نباید بیشتر از ۱۶ کیلوبایت باشد."),
  order_index: z.number().int().min(0).max(100).default(0),
});

export const createProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "عنوان پروژه باید دست‌کم ۳ کاراکتر باشد.")
    .max(120, "عنوان پروژه نباید بیشتر از ۱۲۰ کاراکتر باشد."),
  summary: z
    .string()
    .trim()
    .max(240, "خلاصه پروژه نباید بیشتر از ۲۴۰ کاراکتر باشد.")
    .default(""),
  visibility: projectVisibilitySchema.default("public"),
  tags: z
    .array(projectTagEnum)
    .max(3, "حداکثر ۳ موضوع می‌توانید انتخاب کنید.")
    .default([]),
  templateId: projectTemplateIdSchema.default("math-theorem"),
});

export const updateProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "عنوان پروژه باید دست‌کم ۳ کاراکتر باشد.")
    .max(120, "عنوان پروژه نباید بیشتر از ۱۲۰ کاراکتر باشد.")
    .optional(),
  summary: z
    .string()
    .trim()
    .max(240, "خلاصه پروژه نباید بیشتر از ۲۴۰ کاراکتر باشد.")
    .optional(),
  notes_md: z
    .string()
    .max(24_000, "یادداشت پروژه بیش از حد طولانی است.")
    .optional(),
  visibility: projectVisibilitySchema.optional(),
  tags: z
    .array(projectTagEnum)
    .max(3, "حداکثر ۳ موضوع می‌توانید انتخاب کنید.")
    .optional(),
  files: z
    .array(projectFileInputSchema)
    .min(1, "پروژه باید دست‌کم یک فایل .lean داشته باشد.")
    .max(MAX_PROJECT_FILES, "حداکثر ۸ فایل .lean در هر پروژه مجاز است.")
    .optional(),
});

export const verifyProjectRequestSchema = z.object({
  files: z
    .array(
      z.object({
        id: z.string().min(1),
        name: projectFileNameSchema,
        content: z.string().max(MAX_PROJECT_FILE_BYTES),
        order_index: z.number().int().min(0).max(100).default(0),
      })
    )
    .min(1)
    .max(MAX_PROJECT_FILES)
    .optional(),
  persist: z.boolean().default(true),
});

export const createProjectCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, "متن نظر باید دست‌کم ۲ کاراکتر باشد.")
    .max(6_000, "متن نظر بیش از حد طولانی است."),
});

export function isUuid(value: string): boolean {
  return UUID_RE.test(value.trim());
}

export function generateProjectSlug(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const base = ascii.length >= 3 ? ascii : "lean-project";
  return `${base}-${randomSuffix}`.replace(/-+$/g, "");
}

export function hasDuplicateFileNames(
  files: readonly { readonly name: string }[]
): boolean {
  const seen = new Set<string>();
  for (const file of files) {
    const key = file.name.trim().toLowerCase();
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}
