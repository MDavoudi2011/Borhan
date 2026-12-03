import { z } from "zod";
import { LessonStepSchema, type Lesson, type LessonStep } from "@/engine/schema";
import type {
  DailyChallengeRow,
  PracticeDifficulty,
  PracticeExerciseRow,
} from "@/lib/supabase/types";

export const PracticeDifficultySchema = z.enum(["easy", "medium", "hard"]);

export const InteractiveOnlyStepSchema = LessonStepSchema.refine(
  (step) => step.type !== "concept",
  { message: "Daily challenge steps must be interactive (no concept steps)." }
);

export const GeneratedDailyChallengeSchema = z.object({
  title: z.string().min(3).max(80),
  summary: z.string().min(8).max(180),
  difficulty: PracticeDifficultySchema,
  steps: z.array(InteractiveOnlyStepSchema).min(2).max(3),
});

export type GeneratedDailyChallenge = z.infer<
  typeof GeneratedDailyChallengeSchema
>;

export interface DailyChallengeItem {
  readonly id: string;
  readonly challengeDate: string;
  readonly title: string;
  readonly summary: string;
  readonly difficulty: PracticeDifficulty;
  readonly xpReward: number;
  readonly steps: readonly LessonStep[];
}

export interface PracticeExerciseItem {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly difficulty: PracticeDifficulty;
  readonly tactics: readonly string[];
  readonly xpReward: number;
  readonly steps: readonly LessonStep[];
  readonly createdAt: string;
}

const StepsArraySchema = z.array(LessonStepSchema).min(1);

export function parseDailyChallengeRow(
  row: DailyChallengeRow
): DailyChallengeItem | null {
  const stepsResult = StepsArraySchema.safeParse(row.steps);
  if (!stepsResult.success) return null;

  return {
    id: row.id,
    challengeDate: row.challenge_date,
    title: row.title,
    summary: row.summary,
    difficulty: row.difficulty,
    xpReward: row.xp_reward,
    steps: stepsResult.data,
  };
}

export function parsePracticeExerciseRow(
  row: PracticeExerciseRow
): PracticeExerciseItem | null {
  const stepsResult = StepsArraySchema.safeParse(row.steps);
  if (!stepsResult.success) return null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    difficulty: row.difficulty,
    tactics: row.tactics ?? [],
    xpReward: row.xp_reward,
    steps: stepsResult.data,
    createdAt: row.created_at,
  };
}

/** Adapts a challenge or practice exercise into a Lesson object for the shared runner. */
export function toPlayableLesson(params: {
  id: string;
  slug: string;
  title: string;
  summary: string;
  xpReward: number;
  steps: readonly LessonStep[];
}): Lesson {
  return {
    id: params.id,
    slug: params.slug,
    unitId: "practice",
    title: params.title,
    summary: params.summary,
    order: 1,
    xpReward: params.xpReward,
    steps: [...params.steps],
  };
}
