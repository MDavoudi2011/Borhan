import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { DAILY_CHALLENGE_FALLBACKS } from "@/data/daily-challenge-fallbacks";
import {
  generateDailyChallengeWithRetry,
  setGenerateContentForTests,
  verifyGeneratedChallenge,
} from "@/lib/ai/generate-daily-challenge";
import type { GeneratedCodingChallenge } from "@/engine/practice-schema";

const envKeys = ["GEMINI_API_KEY", "GEMINI_MODEL"] as const;
const saved: Record<string, string | undefined> = {};
for (const key of envKeys) saved[key] = process.env[key];

function setEnv(patch: Partial<Record<(typeof envKeys)[number], string | undefined>>) {
  for (const key of envKeys) {
    const value = patch[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

afterEach(() => {
  setGenerateContentForTests(null);
  for (const key of envKeys) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

const valid = DAILY_CHALLENGE_FALLBACKS[0];

function candidateJson(overrides: Partial<Record<string, string>> = {}): string {
  return JSON.stringify({ ...valid, ...overrides });
}

describe("verifyGeneratedChallenge", () => {
  it("accepts curated fallback challenges", () => {
    for (const challenge of DAILY_CHALLENGE_FALLBACKS) {
      assert.equal(verifyGeneratedChallenge(challenge), null, challenge.title);
    }
  });

  it("reports starter parse errors and failing solutions", () => {
    const brokenStarter = { ...valid, starter_code: "not a lean file at all" };
    assert.match(verifyGeneratedChallenge(brokenStarter) ?? "", /starter_code parse error/);

    const sorry = { ...valid, solution_code: valid.starter_code };
    assert.match(verifyGeneratedChallenge(sorry) ?? "", /solution_code failed Lean checker verification/);

    const incompleteSolution = {
      ...valid,
      solution_code: valid.starter_code.replace("sorry", "intro"),
    };
    assert.notEqual(verifyGeneratedChallenge(incompleteSolution), null);
  });
});

describe("generateDailyChallengeWithRetry without a key", () => {
  it("returns a verified fallback with a warning and no attempts", async () => {
    setEnv({ GEMINI_API_KEY: undefined });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.equal(result.source, "fallback");
    assert.equal(result.attempts, 0);
    assert.equal(result.modelUsed, undefined);
    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /Missing GEMINI_API_KEY/);
    assert.equal(verifyGeneratedChallenge(result.challenge), null);
  });

  it("is deterministic per date seed and avoids recent titles", async () => {
    setEnv({ GEMINI_API_KEY: undefined });
    const first = await generateDailyChallengeWithRetry([], "2025-04-01");
    const second = await generateDailyChallengeWithRetry([], "2025-04-01");
    assert.equal(first.challenge.title, second.challenge.title);

    const recent = DAILY_CHALLENGE_FALLBACKS.slice(0, -1).map((c) => c.title);
    const avoided = await generateDailyChallengeWithRetry(recent, "2025-04-01");
    assert.equal(avoided.challenge.title, DAILY_CHALLENGE_FALLBACKS[DAILY_CHALLENGE_FALLBACKS.length - 1].title);

    const allUsed = DAILY_CHALLENGE_FALLBACKS.map((c) => c.title);
    const stillValid = await generateDailyChallengeWithRetry(allUsed, "2025-04-01");
    assert.equal(verifyGeneratedChallenge(stillValid.challenge), null);
  });
});

describe("generateDailyChallengeWithRetry with Gemini", () => {
  it("returns the first verified candidate and honours GEMINI_MODEL", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "custom-model" });
    const models: string[] = [];
    setGenerateContentForTests(async ({ model }) => {
      models.push(model);
      return { text: candidateJson() };
    });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.equal(result.source, "gemini");
    assert.equal(result.attempts, 1);
    assert.equal(result.modelUsed, "custom-model");
    assert.deepEqual(result.warnings, []);
    assert.deepEqual(models, ["custom-model"]);
    assert.equal(result.challenge.title, valid.title);
  });

  it("defaults the first model and survives JSON fences", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: undefined });
    const seen: string[] = [];
    setGenerateContentForTests(async () => {
      seen.push("once");
      return { text: "```json\n" + candidateJson() + "\n```" };
    });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.equal(result.modelUsed, "gemini-3.5-flash-lite");
    assert.equal(result.source, "gemini");
    assert.equal(seen.length, 1);
  });

  it("retries after schema failures with feedback in the next prompt", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: undefined });
    const prompts: string[] = [];
    let calls = 0;
    setGenerateContentForTests(async ({ prompt }) => {
      prompts.push(prompt);
      calls += 1;
      if (calls === 1) return { text: JSON.stringify({ title: "x" }) };
      return { text: candidateJson() };
    });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.equal(result.source, "gemini");
    assert.equal(result.attempts, 2);
    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /schema validation failed/);
    assert.match(prompts[0], /Return a JSON object/);
    assert.match(prompts[1], /PREVIOUS ATTEMPT FAILED VERIFICATION/);
  });

  it("retries after Lean verification failures", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: undefined });
    let calls = 0;
    setGenerateContentForTests(async () => {
      calls += 1;
      return { text: calls === 1 ? candidateJson({ solution_code: valid.starter_code }) : candidateJson() };
    });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.equal(result.source, "gemini");
    assert.equal(result.attempts, 2);
    assert.match(result.warnings[0], /proof verification failed/);
  });

  it("falls back after three failed attempts and collects warnings", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: undefined });
    let calls = 0;
    setGenerateContentForTests(async () => {
      calls += 1;
      return { text: calls === 1 ? "" : JSON.stringify({ nope: true }) };
    });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.equal(result.source, "fallback");
    assert.equal(result.attempts, 3);
    assert.equal(result.warnings.length, 3);
    assert.match(result.warnings[0], /empty response/);
    assert.match(result.warnings[1], /schema validation failed/);
    assert.equal(calls, 3);
    assert.equal(verifyGeneratedChallenge(result.challenge), null);
  });

  it("switches models on rate-limit or deprecation errors", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "primary-model" });
    const models: string[] = [];
    setGenerateContentForTests(async ({ model }) => {
      models.push(model);
      if (models.length === 1) throw new Error("429 RESOURCE_EXHAUSTED");
      return { text: candidateJson() };
    });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.deepEqual(models, ["primary-model", "gemini-3.5-flash-lite"]);
    assert.equal(result.source, "gemini");
    assert.equal(result.attempts, 2);
    assert.equal(result.modelUsed, "gemini-3.5-flash-lite");
    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /429 RESOURCE_EXHAUSTED/);
  });

  it("keeps the model on generic errors", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "primary-model" });
    const models: string[] = [];
    setGenerateContentForTests(async ({ model }) => {
      models.push(model);
      if (models.length === 1) throw new Error("socket hang up");
      return { text: candidateJson() };
    });
    const result = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.deepEqual(models, ["primary-model", "primary-model"]);
    assert.equal(result.modelUsed, "primary-model");
  });

  it("repairs LaTeX control characters and single-backslash escapes", async () => {
    setEnv({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: undefined });
    const statement = "$\u000corall a, a = a$ and $\u0009o x$ and $\u0008egin{matrix}$";
    setGenerateContentForTests(async () => ({
      text: candidateJson({ statement } as Partial<GeneratedCodingChallenge>),
    }));
    const repaired = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.ok(repaired.challenge.statement.includes("\\forall"));
    assert.ok(repaired.challenge.statement.includes("\\to x"));
    assert.ok(repaired.challenge.statement.includes("\\begin{matrix}"));

    const rawJson =
      '{"title":"عنوان معتبر تست","summary":"خلاصه معتبر تست","statement":"$\\\\forall a, a = a$","difficulty":"easy","starter_code":' +
      JSON.stringify(valid.starter_code) +
      ',"solution_code":' +
      JSON.stringify(valid.solution_code) +
      "}";
    setGenerateContentForTests(async () => ({ text: rawJson }));
    const singleBackslash = await generateDailyChallengeWithRetry([], "2025-01-01");
    assert.equal(singleBackslash.source, "gemini");
    assert.equal(singleBackslash.challenge.statement, "$\\forall a, a = a$");
  });
});
