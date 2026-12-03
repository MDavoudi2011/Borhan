"use client";

import { useCallback, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  PracticeCompleteCard,
  type PracticeCompletionStatus,
} from "@/components/practice/practice-complete-card";
import { ProofPlayer } from "@/components/proof-player/proof-player";
import { PRACTICE_COPY } from "@/data/practice";
import { toPlayableLesson } from "@/engine/practice-schema";
import {
  markGuestDailyCompleted,
  markGuestExerciseCompleted,
} from "@/engine/practice-storage";
import type { LessonStep } from "@/engine/schema";
import { useProgress } from "@/engine/use-progress";
import { createClient } from "@/lib/supabase/client";

export interface PracticeSessionPlayerProps {
  mode: "daily" | "exercise";
  entityId: string;
  slug: string;
  title: string;
  summary: string;
  xpReward: number;
  steps: readonly LessonStep[];
}

export function PracticeSessionPlayer({
  mode,
  entityId,
  slug,
  title,
  summary,
  xpReward,
  steps,
}: PracticeSessionPlayerProps) {
  const { user } = useAuth();
  const { refreshRemoteProgress } = useProgress();
  const [rewardStatus, setRewardStatus] = useState<PracticeCompletionStatus>({
    kind: "guest",
    potentialXp: xpReward,
  });

  const playableLesson = useMemo(
    () => toPlayableLesson({ id: entityId, slug, title, summary, xpReward, steps }),
    [entityId, slug, title, summary, xpReward, steps]
  );

  const handleComplete = useCallback(() => {
    if (!user) {
      if (mode === "daily") markGuestDailyCompleted(entityId);
      else markGuestExerciseCompleted(entityId);
      setRewardStatus({ kind: "guest", potentialXp: xpReward });
      return;
    }

    setRewardStatus({ kind: "saving" });
    const supabase = createClient();

    const rpcCall =
      mode === "daily"
        ? supabase.rpc("complete_daily_challenge", { p_challenge_id: entityId })
        : supabase.rpc("complete_practice_exercise", { p_exercise_id: entityId });

    void Promise.resolve(rpcCall)
      .then(async ({ data, error }) => {
        if (error) {
          setRewardStatus({ kind: "review" });
          return;
        }
        const row = data?.[0];
        if (row?.newly_completed && row.xp_awarded > 0) {
          setRewardStatus({ kind: "awarded", xpAwarded: row.xp_awarded });
          await refreshRemoteProgress();
        } else {
          setRewardStatus({ kind: "review" });
        }
      })
      .catch(() => {
        setRewardStatus({ kind: "review" });
      });
  }, [user, mode, entityId, xpReward, refreshRemoteProgress]);

  return (
    <ProofPlayer
      lesson={playableLesson}
      closeHref="/practice"
      closeAriaLabel={PRACTICE_COPY.player.closeAriaLabel}
      finishLabel={
        mode === "daily"
          ? PRACTICE_COPY.player.finishDailyLabel
          : PRACTICE_COPY.player.finishExerciseLabel
      }
      onComplete={handleComplete}
      renderCompleted={({ summary: completionSummary, onRestart }) => (
        <PracticeCompleteCard
          mode={mode}
          title={title}
          summary={completionSummary}
          rewardStatus={rewardStatus}
          onRestart={onRestart}
        />
      )}
    />
  );
}
