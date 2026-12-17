import { z } from "zod";

const GUEST_PRACTICE_KEY = "borhan_practice_guest_v1";

const GuestPracticeSchema = z.object({
  version: z.literal(1),
  dailyIds: z.array(z.string()),
  exerciseIds: z.array(z.string()),
});

export type GuestPracticeState = z.infer<typeof GuestPracticeSchema>;

const EMPTY_GUEST_PRACTICE: GuestPracticeState = {
  version: 1,
  dailyIds: [],
  exerciseIds: [],
};

export function readGuestPractice(): GuestPracticeState {
  if (typeof window === "undefined") return EMPTY_GUEST_PRACTICE;
  try {
    const raw = window.localStorage.getItem(GUEST_PRACTICE_KEY);
    if (!raw) return EMPTY_GUEST_PRACTICE;
    const parsed = GuestPracticeSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY_GUEST_PRACTICE;
  } catch {
    return EMPTY_GUEST_PRACTICE;
  }
}

function writeGuestPractice(state: GuestPracticeState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_PRACTICE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode errors safely.
  }
}

export function markGuestDailyCompleted(challengeId: string): boolean {
  const current = readGuestPractice();
  if (current.dailyIds.includes(challengeId)) return false;
  writeGuestPractice({
    ...current,
    dailyIds: [...current.dailyIds, challengeId],
  });
  return true;
}

export function markGuestExerciseCompleted(exerciseId: string): boolean {
  const current = readGuestPractice();
  if (current.exerciseIds.includes(exerciseId)) return false;
  writeGuestPractice({
    ...current,
    exerciseIds: [...current.exerciseIds, exerciseId],
  });
  return true;
}

export function hasGuestPracticeData(state: GuestPracticeState): boolean {
  return state.dailyIds.length > 0 || state.exerciseIds.length > 0;
}

export function clearGuestPractice(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GUEST_PRACTICE_KEY);
  } catch {
    // Ignore storage errors safely.
  }
}

