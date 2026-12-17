import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyLessonCompletion,
  DEFAULT_PROGRESS,
  getActiveLessonSlug,
  getEffectiveStreak,
  isLessonMasteredInProgress,
  isLessonUnlockedInProgress,
} from "@/engine/progress-store";
import {
  getTehranDateString,
  getTehranPreviousDateString,
} from "@/lib/date";

describe("progress-store & Tehran streak dates", () => {
  it("computes Tehran today and yesterday consistently across DST/month boundaries", () => {
    const march1 = new Date("2026-03-01T10:00:00Z");
    assert.equal(getTehranDateString(march1), "2026-03-01");
    assert.equal(getTehranPreviousDateString(march1), "2026-02-28");

    const tehranMidnightEdge = new Date("2026-05-10T21:00:00Z"); // 00:30+03:30 next day in Tehran
    assert.equal(getTehranDateString(tehranMidnightEdge), "2026-05-11");
    assert.equal(getTehranPreviousDateString(tehranMidnightEdge), "2026-05-10");
  });

  it("evaluates effective streak against Tehran date", () => {
    const now = new Date("2026-06-15T12:00:00Z");
    const todayTehran = getTehranDateString(now);
    const yesterdayTehran = getTehranPreviousDateString(now);

    assert.equal(
      getEffectiveStreak(
        { ...DEFAULT_PROGRESS, streak: 4, lastActiveDate: todayTehran },
        now
      ),
      4
    );
    assert.equal(
      getEffectiveStreak(
        { ...DEFAULT_PROGRESS, streak: 4, lastActiveDate: yesterdayTehran },
        now
      ),
      4
    );
    assert.equal(
      getEffectiveStreak(
        { ...DEFAULT_PROGRESS, streak: 4, lastActiveDate: "2026-06-13" },
        now
      ),
      0
    );
  });

  it("handles lesson completion, mastery, unlocking, and active frontier", () => {
    const slugs = ["l1", "l2", "l3", "l4"];
    const first = applyLessonCompletion(
      DEFAULT_PROGRESS,
      "l1",
      25,
      new Date("2026-06-15T12:00:00Z")
    );
    assert.equal(first.isFirstCompletion, true);
    assert.equal(first.xpEarned, 25);
    assert.equal(first.next.xp, 25);
    assert.equal(first.next.streak, 1);

    assert.equal(isLessonUnlockedInProgress(first.next, "l2", slugs), true);
    assert.equal(isLessonUnlockedInProgress(first.next, "l3", slugs), false);
    assert.equal(
      isLessonMasteredInProgress(first.next, "l2", slugs, "l3"),
      true
    );
    assert.equal(
      getActiveLessonSlug(first.next, slugs, "l3"),
      "l3"
    );
  });
});
