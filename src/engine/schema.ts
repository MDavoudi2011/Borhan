import { z } from "zod";

export const HypothesisSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
});

export const ProofStateSchema = z.object({
  hypotheses: z.array(HypothesisSchema),
  goal: z.string().min(1),
  codeLines: z.array(z.string()).min(1),
  activeLine: z.number().int().positive().optional(),
  accomplished: z.boolean().optional(),
});

export const StepOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  feedbackFa: z.string().min(1),
});

const BaseStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  prompt: z.string().min(1),
  proofTitle: z.string().min(1).optional(),
  hint: z.string().min(1).optional(),
});

export const ConceptStepSchema = BaseStepSchema.extend({
  type: z.literal("concept"),
  body: z.array(z.string().min(1)).min(1),
  proofState: ProofStateSchema,
  takeaway: z.string().min(1).optional(),
});

const InteractiveOptionsFields = {
  initialProofState: ProofStateSchema,
  nextProofState: ProofStateSchema,
  options: z.array(StepOptionSchema).min(2),
  correctOptionId: z.string().min(1),
};

export const TacticSelectStepSchema = BaseStepSchema.extend({
  type: z.literal("tactic-select"),
  ...InteractiveOptionsFields,
});

export const FillBlankStepSchema = BaseStepSchema.extend({
  type: z.literal("fill-blank"),
  templatePrefix: z.string(),
  templateSuffix: z.string(),
  ...InteractiveOptionsFields,
});

export const GoalPredictStepSchema = BaseStepSchema.extend({
  type: z.literal("goal-predict"),
  appliedTactic: z.string().min(1),
  ...InteractiveOptionsFields,
});

export const CodeWriteStepSchema = BaseStepSchema.extend({
  type: z.literal("code-write"),
  starterCode: z.string().min(1),
  solutionCode: z.string().min(1),
  successMessage: z.string().min(1),
});

export const LessonStepSchema = z
  .discriminatedUnion("type", [
    ConceptStepSchema,
    TacticSelectStepSchema,
    FillBlankStepSchema,
    GoalPredictStepSchema,
    CodeWriteStepSchema,
  ])
  .superRefine((step, ctx) => {
    if (step.type === "concept" || step.type === "code-write") return;

    const optionIds = new Set<string>();
    for (const option of step.options) {
      if (optionIds.has(option.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate option id "${option.id}" in step "${step.id}".`,
          path: ["options"],
        });
      }
      optionIds.add(option.id);
    }

    if (!optionIds.has(step.correctOptionId)) {
      ctx.addIssue({
        code: "custom",
        message: `correctOptionId "${step.correctOptionId}" not found in options for step "${step.id}".`,
        path: ["correctOptionId"],
      });
    }
  });

const SlugSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case.");

export const LessonSchema = z.object({
  id: z.string().min(1),
  slug: SlugSchema,
  unitId: z.string().min(1),
  title: z.string().min(1),
  shortTitle: z.string().min(1).optional(),
  summary: z.string().min(1),
  order: z.number().int().positive(),
  xpReward: z.number().int().positive().default(25),
  isExam: z.boolean().optional(),
  steps: z.array(LessonStepSchema).min(1),
});

export const UpcomingLessonSchema = z.object({
  id: z.string().min(1),
  slug: SlugSchema,
  unitId: z.string().min(1),
  title: z.string().min(1),
  shortTitle: z.string().min(1).optional(),
  summary: z.string().min(1),
  order: z.number().int().positive(),
  comingSoon: z.literal(true),
});

export const UnitSchema = z.object({
  id: z.string().min(1),
  slug: SlugSchema,
  title: z.string().min(1),
  summary: z.string().min(1),
  order: z.number().int().nonnegative(),
  comingSoon: z.boolean().default(false),
  lessonSlugs: z.array(z.string().min(1)).default([]),
  upcomingLessons: z.array(UpcomingLessonSchema).default([]),
});

export type Hypothesis = z.infer<typeof HypothesisSchema>;
export type ProofState = z.infer<typeof ProofStateSchema>;
export type StepOption = z.infer<typeof StepOptionSchema>;
export type ConceptStep = z.infer<typeof ConceptStepSchema>;
export type TacticSelectStep = z.infer<typeof TacticSelectStepSchema>;
export type FillBlankStep = z.infer<typeof FillBlankStepSchema>;
export type GoalPredictStep = z.infer<typeof GoalPredictStepSchema>;
export type CodeWriteStep = z.infer<typeof CodeWriteStepSchema>;
export type LessonStep = z.infer<typeof LessonStepSchema>;
export type OptionInteractiveStep =
  | TacticSelectStep
  | FillBlankStep
  | GoalPredictStep;
export type InteractiveLessonStep = Exclude<LessonStep, ConceptStep>;
export type Lesson = z.infer<typeof LessonSchema>;
export type UpcomingLesson = z.infer<typeof UpcomingLessonSchema>;
export type Unit = z.infer<typeof UnitSchema>;

export function validateLesson(input: unknown): Lesson {
  return LessonSchema.parse(input);
}

export function validateUnit(input: unknown): Unit {
  return UnitSchema.parse(input);
}
