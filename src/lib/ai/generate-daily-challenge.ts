import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { DAILY_CHALLENGE_FALLBACKS } from "@/data/daily-challenge-fallbacks";
import { checkLeanProof } from "@/engine/lean-checker";
import { parseLeanProof } from "@/engine/lean-checker/parser";
import {
  GeneratedCodingChallengeSchema,
  type GeneratedCodingChallenge,
} from "@/engine/practice-schema";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
] as const;
const MAX_GEMINI_ATTEMPTS = 3; // 1 initial attempt + up to 2 retries
const GEMINI_TIMEOUT_MS = 14_000;

const CHALLENGE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
    statement: { type: Type.STRING },
    difficulty: {
      type: Type.STRING,
      enum: ["easy", "medium", "hard", "expert"],
    },
    starter_code: { type: Type.STRING },
    solution_code: { type: Type.STRING },
  },
  required: [
    "title",
    "summary",
    "statement",
    "difficulty",
    "starter_code",
    "solution_code",
  ],
};

export interface DailyChallengeGenerationResult {
  readonly challenge: GeneratedCodingChallenge;
  readonly source: "gemini" | "fallback";
  readonly modelUsed?: string;
  readonly attempts: number;
  readonly warnings: readonly string[];
}

function buildModelCandidates(configuredModel?: string): string[] {
  const candidates: string[] = [];
  const trimmed = configuredModel?.trim();
  if (trimmed) candidates.push(trimmed);
  for (const fallback of FALLBACK_MODELS) {
    if (!candidates.includes(fallback)) candidates.push(fallback);
  }
  return candidates;
}

function buildPrompt(
  recentTitles: readonly string[],
  retryFeedback?: string
): string {
  const avoidList =
    recentTitles.length > 0
      ? recentTitles.map((t) => `- ${t}`).join("\n")
      : "- (none yet)";

  const basePrompt = `You are a Lean 4 formal mathematics author for "Borhan" (برهان), a Persian coding platform for theorem proving.

Generate ONE original, 100% mathematically sound Lean 4 coding problem in natural Persian.

STRICT ENGINE COMPATIBILITY RULES:
- Use ONLY syntax supported by our symbolic Lean 4 checker:
  - Header: \`theorem <name> (<params>) : <goal> := by\` (types: \`Nat\`, \`Prop\`; operators: \`=\`, \`+\`, \`*\`, \`→\`, \`∀\`, \`∧\`, \`∨\`, \`¬\`, \`Nat.succ\`).
  - Supported tactics ONLY: \`rfl\`, \`intro\`, \`intros\`, \`exact\`, \`assumption\`, \`apply\`, \`rw [...]\`, \`rw [← ...]\`, \`rw [...] at h\`, \`symm\`, \`constructor\`, \`left\`, \`right\`, \`rcases h with ⟨a, b⟩\`, \`rcases h with a | b\`, \`cases h\`, \`simp\`.
  - Supported built-in lemmas ONLY: \`Nat.add_zero\`, \`Nat.zero_add\`, \`Nat.add_comm\`, \`Nat.add_assoc\`, \`Nat.mul_zero\`, \`Nat.zero_mul\`, \`Nat.mul_one\`, \`Nat.one_mul\`, \`Nat.succ_add\`, \`Nat.add_succ\`, \`And.intro\`, \`Or.inl\`, \`Or.inr\`, \`Eq.symm\`, \`.symm\`.
- \`starter_code\` MUST end with \`  sorry\`.
- \`solution_code\` MUST have the exact same theorem header as \`starter_code\` and a complete, valid proof with NO \`sorry\` and NO \`admit\`.
- Write crisp, natural Persian with standard ی/ک and proper ZWNJ (می‌شود). Never repeat "در Lean 4" at the end of sentences.
- In \`statement\`, format ALL mathematical expressions using standard LaTeX (inline \`$a + 0 = a$\`, \`$\\forall a, b \\in \\mathbb{N}$\`, \`$P \\land Q \\to Q \\land P$\`, and an optional standalone display equation \`$$...$$\`) instead of raw ASCII or backticks. Never include hints or reveal tactic names inside \`statement\`.
- JSON ESCAPING RULE: Every LaTeX backslash inside JSON strings MUST be double-escaped (e.g. \`\\\\forall\`, \`\\\\in\`, \`\\\\mathbb{N}\`, \`\\\\to\`, \`\\\\land\`, \`\\\\lor\`, \`\\\\neg\`, \`\\\\cdot\`).
- Avoid repeating these recent daily challenge titles:
${avoidList}

Return a JSON object with keys: title (Persian 2-5 words), summary (Persian 1 crisp line), statement (Persian + LaTeX, zero hints), difficulty ("easy" | "medium" | "hard" | "expert"), starter_code, solution_code.`;

  if (!retryFeedback) return basePrompt;
  return `${basePrompt}\n\nPREVIOUS ATTEMPT FAILED VERIFICATION. Fix the errors below and return valid JSON:\n${retryFeedback}`;
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

/**
 * Safely parses JSON returned by LLMs even if LaTeX commands like `\mathbb`,
 * `\in`, `\land`, `\lor`, `\cdot` were emitted with a single backslash.
 */
function parseGeminiJson(raw: string): unknown {
  const cleaned = stripJsonFences(raw);
  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    // Double any backslash not followed by a valid JSON escape token
    // (preserving `\\`, `\"`, `\/`, `\b`, `\f`, `\n`, `\r`, `\t`, `\uXXXX`).
    const repaired = cleaned.replace(
      /\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g,
      "\\\\"
    );
    return JSON.parse(repaired) as unknown;
  }
}

/**
 * Restores accidental JSON control characters produced when an LLM writes
 * single-backslash `\forall` (`\f`), `\to` (`\t`), or `\neg` (`\n` inside `$...$`).
 */
function repairStatementLatex(statement: string): string {
  return statement
    .replace(/\u000corall\b/g, "\\forall")
    .replace(/\u0009o\b/g, "\\to")
    .replace(/\u0009imes\b/g, "\\times")
    .replace(/\u0008egin\{/g, "\\begin{");
}

function normalizeCandidate(candidate: GeneratedCodingChallenge): GeneratedCodingChallenge {
  return {
    ...candidate,
    statement: repairStatementLatex(candidate.statement),
  };
}

type GenerateContentOverride = (
  args: { readonly model: string; readonly prompt: string; readonly signal: AbortSignal }
) => Promise<{ readonly text?: string }>;

let generateContentOverride: GenerateContentOverride | null = null;

/** Test seam: bypass the Gemini SDK; pass null to restore. */
export function setGenerateContentForTests(fn: GenerateContentOverride | null): void {
  generateContentOverride = fn;
}

async function requestOnce(
  ai: GoogleGenAI,
  model: string,
  prompt: string
): Promise<unknown> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    if (generateContentOverride) {
      const response = await generateContentOverride({
        model,
        prompt,
        signal: controller.signal,
      });
      const overrideText = response.text?.trim();
      if (!overrideText) throw new Error("Gemini returned an empty response.");
      return parseGeminiJson(overrideText);
    }

    const generationPromise = ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: CHALLENGE_RESPONSE_SCHEMA,
        temperature: 0.4,
        abortSignal: controller.signal,
      },
    });
    generationPromise.catch(() => {});

    const response = await Promise.race([
      generationPromise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(
            new Error(`Gemini request timed out after ${GEMINI_TIMEOUT_MS}ms.`)
          );
        }, GEMINI_TIMEOUT_MS);
      }),
    ]);

    const text = response.text?.trim();
    if (!text) throw new Error("Gemini returned an empty response.");
    return parseGeminiJson(text);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function verifyGeneratedChallenge(
  candidate: GeneratedCodingChallenge
): string | null {
  try {
    parseLeanProof(candidate.starter_code);
  } catch (err) {
    return `starter_code parse error: ${err instanceof Error ? err.message : "invalid"}`;
  }

  const check = checkLeanProof(candidate.solution_code, candidate.starter_code);
  if (!check.ok || !check.accomplished) {
    const detail = check.error
      ? `Line ${check.error.line}: ${check.error.detailEn ?? check.error.messageFa}`
      : `Proof incomplete; remaining goals: ${check.goals.map((g) => g.target).join("; ")}`;
    return `solution_code failed Lean checker verification: ${detail}`;
  }

  return null;
}

function pickVerifiedFallback(
  recentTitles: readonly string[],
  dateSeed: string
): GeneratedCodingChallenge {
  const used = new Set(recentTitles);
  const unused = DAILY_CHALLENGE_FALLBACKS.filter((c) => !used.has(c.title));
  const pool = unused.length > 0 ? unused : DAILY_CHALLENGE_FALLBACKS;

  let hash = 0;
  for (let i = 0; i < dateSeed.length; i++) {
    hash = (hash * 31 + dateSeed.charCodeAt(i)) >>> 0;
  }

  for (let offset = 0; offset < pool.length; offset++) {
    const candidate = pool[(hash + offset) % pool.length];
    if (verifyGeneratedChallenge(candidate) === null) {
      return candidate;
    }
  }

  return DAILY_CHALLENGE_FALLBACKS[0];
}

export async function generateDailyChallengeWithRetry(
  recentTitles: readonly string[],
  dateSeed: string
): Promise<DailyChallengeGenerationResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const modelCandidates = buildModelCandidates(
    process.env.GEMINI_MODEL || DEFAULT_MODEL
  );
  const warnings: string[] = [];

  if (!apiKey) {
    const msg = "Missing GEMINI_API_KEY; using verified fallback pool.";
    console.error("[cron/daily-challenge]", msg);
    warnings.push(msg);
    return {
      challenge: pickVerifiedFallback(recentTitles, dateSeed),
      source: "fallback",
      attempts: 0,
      warnings,
    };
  }

  const ai = new GoogleGenAI({ apiKey });
  let modelIndex = 0;
  let lastFeedback = "";

  for (let attempt = 1; attempt <= MAX_GEMINI_ATTEMPTS; attempt++) {
    const model = modelCandidates[Math.min(modelIndex, modelCandidates.length - 1)];
    const prompt = buildPrompt(
      recentTitles,
      attempt === 1 ? undefined : lastFeedback
    );

    try {
      const raw = await requestOnce(ai, model, prompt);
      const parsed = GeneratedCodingChallengeSchema.safeParse(raw);

      if (!parsed.success) {
        lastFeedback = parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ");
        warnings.push(
          `Attempt ${attempt} (${model}) schema validation failed: ${lastFeedback}`
        );
        console.error("[cron/daily-challenge] Schema validation failed", {
          attempt,
          model,
          issues: lastFeedback,
        });
        continue;
      }

      const normalized = normalizeCandidate(parsed.data);
      const verifyError = verifyGeneratedChallenge(normalized);
      if (!verifyError) {
        return {
          challenge: normalized,
          source: "gemini",
          modelUsed: model,
          attempts: attempt,
          warnings,
        };
      }

      lastFeedback = verifyError;
      warnings.push(
        `Attempt ${attempt} (${model}) proof verification failed: ${verifyError}`
      );
      console.error("[cron/daily-challenge] Lean verification failed", {
        attempt,
        model,
        title: normalized.title,
        verifyError,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      lastFeedback = message;
      warnings.push(`Attempt ${attempt} (${model}) error: ${message}`);
      console.error("[cron/daily-challenge] Gemini request failed", {
        attempt,
        model,
        error: message,
      });

      if (
        modelIndex + 1 < modelCandidates.length &&
        /404|429|503|NOT_FOUND|UNAVAILABLE|RESOURCE_EXHAUSTED|no longer available|deprecated/i.test(
          message
        )
      ) {
        modelIndex += 1;
      }
    }
  }

  console.error(
    "[cron/daily-challenge] All Gemini attempts exhausted; activating verified fallback pool.",
    { attempts: MAX_GEMINI_ATTEMPTS, warnings }
  );

  return {
    challenge: pickVerifiedFallback(recentTitles, dateSeed),
    source: "fallback",
    attempts: MAX_GEMINI_ATTEMPTS,
    warnings,
  };
}
