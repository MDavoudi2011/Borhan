import test from "node:test";
import assert from "node:assert/strict";
import { toPublicLeaderboardEntry } from "../src/lib/leaderboard/projection";

test("leaderboard projection exposes public profile id and normalizes rank", () => {
  const projected = toPublicLeaderboardEntry({
    user_id: "11111111-1111-4111-8111-111111111111",
    display_name: "Test User",
    avatar_url: null,
    xp: 120,
    streak: 4,
    reputation: 30,
    posts_count: 2,
    answers_count: 5,
    rank: "7",
  });

  assert.equal(projected.rank, 7);
  assert.deepEqual(Object.keys(projected).sort(), [
    "answers_count",
    "avatar_url",
    "display_name",
    "posts_count",
    "rank",
    "reputation",
    "streak",
    "user_id",
    "xp",
  ]);
  assert.equal(projected.user_id, "11111111-1111-4111-8111-111111111111");
  assert.equal("created_at" in projected, false);
});
