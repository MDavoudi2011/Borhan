import type { LeaderboardCategoryEntryRow } from "@/lib/supabase/types";

export interface LeaderboardRpcEntryRow {
  readonly user_id: string;
  readonly display_name: string | null;
  readonly avatar_url: string | null;
  readonly xp: number;
  readonly streak: number;
  readonly reputation: number;
  readonly posts_count: number;
  readonly answers_count: number;
  readonly rank: number | string;
}

export function toPublicLeaderboardEntry(
  row: LeaderboardRpcEntryRow
): LeaderboardCategoryEntryRow {
  return {
    user_id: row.user_id,
    display_name: row.display_name,
    avatar_url: row.avatar_url,
    xp: row.xp,
    streak: row.streak,
    reputation: row.reputation,
    posts_count: row.posts_count,
    answers_count: row.answers_count,
    rank: Number(row.rank),
  };
}
