import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseDailyChallengeRow,
  parsePracticeExerciseRow,
} from "@/engine/practice-schema";
import { shuffleOptionsDeterministically } from "@/engine/shuffle-options";
import { toProofLines, toProofStatePreview } from "@/engine/lean-tokenizer";

describe("shuffleOptionsDeterministically", () => {
  it("returns the same reference for 0 or 1 options", () => {
    const empty: string[] = [];
    const single = ["a"];
    assert.equal(shuffleOptionsDeterministically(empty, "s"), empty);
    assert.equal(shuffleOptionsDeterministically(single, "s"), single);
  });

  it("is deterministic per seed and returns a permutation without mutating input", () => {
    const input = ["a", "b", "c", "d", "e"];
    const first = shuffleOptionsDeterministically(input, "seed-1");
    const second = shuffleOptionsDeterministically(input, "seed-1");
    assert.deepEqual(first, second);
    assert.deepEqual([...first].sort(), [...input].sort());
    assert.deepEqual(input, ["a", "b", "c", "d", "e"]);
  });

  it("distributes values across positions over many seeds", () => {
    const counts = [0, 0, 0, 0];
    const options = [0, 1, 2, 3];
    for (let i = 0; i < 200; i += 1) {
      const out = shuffleOptionsDeterministically(options, `seed-${i}`);
      counts[out.indexOf(0)] += 1;
    }
    for (const c of counts) assert.ok(c > 10, `position count too low: ${counts}`);
  });
});

describe("practice-schema parsers", () => {
  const daily = {
    id: "d1",
    challenge_date: "2026-01-01",
    title: "Daily",
    summary: "  sum  ",
    statement: null,
    difficulty: "easy",
    xp_reward: 50,
    starter_code: "theorem t : True := by sorry",
  };

  it("parses a valid daily row and falls back statement to summary", () => {
    const parsed = parseDailyChallengeRow(daily);
    assert.ok(parsed);
    assert.equal(parsed.summary, "sum");
    assert.equal(parsed.statement, "sum");
    assert.equal(parsed.xpReward, 50);
  });

  it("rejects invalid daily rows", () => {
    assert.equal(parseDailyChallengeRow({ ...daily, starter_code: "   " }), null);
    assert.equal(parseDailyChallengeRow({ ...daily, difficulty: "insane" }), null);
    assert.equal(parseDailyChallengeRow({ ...daily, xp_reward: -1 }), null);
    assert.equal(parseDailyChallengeRow(null), null);
  });

  it("parses valid exercise rows with defaults", () => {
    const parsed = parsePracticeExerciseRow({
      id: "e1",
      slug: "ex",
      title: "Ex",
      summary: null,
      statement: "  statement  ",
      difficulty: "expert",
      tactics: null,
      xp_reward: 10,
      starter_code: "theorem e : True := by trivial",
      created_at: null,
    });
    assert.ok(parsed);
    assert.equal(parsed.tactics.length, 0);
    assert.equal(parsed.statement, "statement");
    assert.equal(parsed.createdAt, "");
    assert.equal(parsePracticeExerciseRow({ id: "", slug: "x", title: "x", difficulty: "easy", xp_reward: 1, starter_code: "a" }), null);
  });
});

describe("lean-tokenizer", () => {
  it("classifies comments, keywords, types and symbols", () => {
    const lines = toProofLines(["theorem t (n : Nat) : n = n := by -- hi", "", "exact rfl"], 3);
    assert.equal(lines.length, 3);
    assert.equal(lines[0].lineNumber, 1);
    assert.equal(lines[0].highlighted, false);
    const kinds = new Map(lines[0].tokens.map((t) => [t.text, t.kind]));
    assert.equal(kinds.get("theorem"), "keyword");
    assert.equal(kinds.get("Nat"), "type");
    assert.equal(kinds.get(":="), "symbol");
    assert.equal(kinds.get("-- hi"), "comment");
    assert.deepEqual(lines[1].tokens, [{ text: " ", kind: "plain" }]);
    assert.equal(lines[2].highlighted, true);
    assert.equal(kinds.get("by"), "keyword");
  });

  it("maps proof state hypotheses and goal for preview", () => {
    const preview = toProofStatePreview({
      hypotheses: [{ name: "h", type: "P" }],
      goal: "P",
      codeLines: ["by trivial"],
      accomplished: true,
    });
    assert.deepEqual(preview, {
      hypotheses: [{ name: "h", expression: "P" }],
      goal: "P",
      accomplished: true,
    });
  });
});
