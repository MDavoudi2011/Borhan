import { z } from "zod";
import type { PracticeDifficulty } from "@/lib/supabase/types";

export const PracticeDifficultySchema = z.enum([
  "easy",
  "medium",
  "hard",
  "expert",
]);

export const GeneratedCodingChallengeSchema = z.object({
  title: z.string().min(3).max(80),
  summary: z.string().min(8).max(180),
  statement: z.string().min(12).max(600),
  difficulty: PracticeDifficultySchema,
  starter_code: z.string().min(15).max(1200),
  solution_code: z.string().min(15).max(1600),
});

export type GeneratedCodingChallenge = z.infer<
  typeof GeneratedCodingChallengeSchema
>;

export interface DailyChallengeItem {
  readonly id: string;
  readonly challengeDate: string;
  readonly title: string;
  readonly summary: string;
  readonly statement: string;
  readonly difficulty: PracticeDifficulty;
  readonly xpReward: number;
  readonly starterCode: string;
}

export interface PracticeExerciseItem {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly statement: string;
  readonly difficulty: PracticeDifficulty;
  readonly tactics: readonly string[];
  readonly xpReward: number;
  readonly starterCode: string;
  readonly createdAt: string;
}

const DailyChallengeRowSchema = z.object({
  id: z.string().min(1),
  challenge_date: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().nullable().optional(),
  statement: z.string().nullable().optional(),
  difficulty: PracticeDifficultySchema,
  xp_reward: z.number().int().nonnegative(),
  starter_code: z
    .string()
    .refine((value) => value.trim().length > 0, "starter_code cannot be empty"),
});

const PracticeExerciseRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().nullable().optional(),
  statement: z.string().nullable().optional(),
  difficulty: PracticeDifficultySchema,
  tactics: z.array(z.string()).nullable().optional(),
  xp_reward: z.number().int().nonnegative(),
  starter_code: z
    .string()
    .refine((value) => value.trim().length > 0, "starter_code cannot be empty"),
  created_at: z.string().nullable().optional(),
});

export function parseDailyChallengeRow(row: unknown): DailyChallengeItem | null {
  const parsed = DailyChallengeRowSchema.safeParse(row);
  if (!parsed.success) {
    console.error("[practice-schema] Skipping invalid daily_challenge row", {
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
    return null;
  }

  const data = parsed.data;
  const summary = data.summary?.trim() ?? "";
  return {
    id: data.id,
    challengeDate: data.challenge_date,
    title: data.title,
    summary,
    statement: data.statement?.trim() || summary,
    difficulty: data.difficulty,
    xpReward: data.xp_reward,
    starterCode: data.starter_code,
  };
}

export function parsePracticeExerciseRow(
  row: unknown
): PracticeExerciseItem | null {
  const parsed = PracticeExerciseRowSchema.safeParse(row);
  if (!parsed.success) {
    console.error("[practice-schema] Skipping invalid practice_exercise row", {
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    });
    return null;
  }

  const data = parsed.data;
  const summary = data.summary?.trim() ?? "";
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    summary,
    statement: data.statement?.trim() || summary,
    difficulty: data.difficulty,
    tactics: data.tactics ?? [],
    xpReward: data.xp_reward,
    starterCode: data.starter_code,
    createdAt: data.created_at ?? "",
  };
}
