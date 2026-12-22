import { z } from "zod";

export const MAX_CHECK_CODE_BYTES = 16_384;

export const checkRequestSchema = z
  .object({
    code: z
      .string()
      .max(MAX_CHECK_CODE_BYTES, "حجم کد بیش از حد مجاز (۱۶ کیلوبایت) است."),
    mode: z.enum(["lesson", "practice", "community"], {
      error: "حالت بررسی کد نامعتبر است.",
    }),
    slug: z.string().trim().min(1).max(200).optional(),
    stepId: z.string().trim().min(1).max(200).optional(),
    challengeId: z.string().uuid().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.mode === "lesson") {
      if (!value.slug) {
        ctx.addIssue({
          code: "custom",
          path: ["slug"],
          message: "شناسهٔ درس الزامی است.",
        });
      }
      if (!value.stepId) {
        ctx.addIssue({
          code: "custom",
          path: ["stepId"],
          message: "شناسهٔ مرحلهٔ درس الزامی است.",
        });
      }
    }

    if (value.mode === "practice") {
      if (!value.slug && !value.challengeId) {
        ctx.addIssue({
          code: "custom",
          path: ["slug"],
          message: "شناسهٔ تمرین الزامی است.",
        });
      }
      if (value.slug && value.challengeId) {
        ctx.addIssue({
          code: "custom",
          path: ["slug"],
          message: "فقط یکی از شناسهٔ تمرین یا چالش روز مجاز است.",
        });
      }
    }
  });

export type CheckRequest = z.infer<typeof checkRequestSchema>;
