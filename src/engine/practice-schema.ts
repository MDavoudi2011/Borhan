import { z } from "zod";
import type {
  DailyChallengeRow,
  PracticeDifficulty,
  PracticeExerciseRow,
} from "@/lib/supabase/types";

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

export function parseDailyChallengeRow(
  row: DailyChallengeRow
): DailyChallengeItem | null {
  if (!row.starter_code?.trim()) return null;
  return {
    id: row.id,
    challengeDate: row.challenge_date,
    title: row.title,
    summary: row.summary,
    statement: row.statement || row.summary,
    difficulty: row.difficulty,
    xpReward: row.xp_reward,
    starterCode: row.starter_code,
  };
}

export function parsePracticeExerciseRow(
  row: PracticeExerciseRow
): PracticeExerciseItem | null {
  if (!row.starter_code?.trim()) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    statement: row.statement || row.summary,
    difficulty: row.difficulty,
    tactics: row.tactics ?? [],
    xpReward: row.xp_reward,
    starterCode: row.starter_code,
    createdAt: row.created_at,
  };
}
