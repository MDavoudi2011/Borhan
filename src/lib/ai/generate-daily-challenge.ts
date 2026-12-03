import { GoogleGenAI } from "@google/genai";
import {
  GeneratedDailyChallengeSchema,
  type GeneratedDailyChallenge,
} from "@/engine/practice-schema";

const DEFAULT_MODEL = "gemini-2.5-flash";

function buildPrompt(recentTitles: readonly string[], retryFeedback?: string): string {
  const avoidList =
    recentTitles.length > 0
      ? recentTitles.map((t) => `- ${t}`).join("\n")
      : "- (none yet)";

  const basePrompt = `You are a Lean 4 formal mathematics curriculum author for "Borhan" (برهان), a Persian interactive theorem-proving platform.

Generate ONE original, 100% mathematically sound Lean 4 daily challenge in natural Persian.

STRICT MATHEMATICAL RULES:
- Use ONLY elementary, verifiable Lean 4 core tactics and Nat/Prop lemmas: rfl, rw, intro, exact, apply, Nat.add_zero, Nat.zero_add, Nat.add_comm, Nat.add_assoc, basic implication/equality chains.
- Every step transition (initialProofState -> nextProofState) MUST be exact in Lean 4.
- Final step's nextProofState MUST have "accomplished": true.
- All option IDs within a step MUST be unique, and correctOptionId MUST match one of them.
- Exactly 2 or 3 steps. ONLY interactive types: "tactic-select", "fill-blank", or "goal-predict". NEVER use "concept".
- For "fill-blank", include "templatePrefix" and "templateSuffix" (strings) and put ___ in codeLines where the blank goes.
- For "goal-predict", include "appliedTactic" (non-empty string) and options starting with "⊢ ".

PERSIAN COPY RULES:
- Clean, natural Persian with proper ی/ک and half-space (ZWNJ, e.g. می‌شود، برنامه‌نویسی).
- Do NOT repeat "در Lean 4" at the end of every sentence.
- Keep title concise (2-5 words) and summary a crisp 1-line sentence.
- Wrap inline Lean code in backticks (e.g. \`rw [h]\`).
- Avoid repeating these recent daily challenge titles:
${avoidList}

OUTPUT JSON SCHEMA (return ONLY raw JSON, no markdown fences):
{
  "title": "string (Persian, 2-5 words)",
  "summary": "string (Persian, 1 crisp sentence)",
  "difficulty": "easy" | "medium" | "hard",
  "steps": [
    {
      "id": "dc-s1",
      "type": "tactic-select" | "fill-blank" | "goal-predict",
      "title": "string",
      "prompt": "string",
      "proofTitle": "string",
      "hint": "string",
      "templatePrefix": "string (ONLY for fill-blank)",
      "templateSuffix": "string (ONLY for fill-blank)",
      "appliedTactic": "string (ONLY for goal-predict)",
      "initialProofState": {
        "hypotheses": [{ "name": "a b", "type": "Nat" }],
        "goal": "string (without ⊢)",
        "codeLines": ["theorem ... := by", "  sorry"],
        "activeLine": 2
      },
      "nextProofState": {
        "hypotheses": [{ "name": "a b", "type": "Nat" }],
        "goal": "string (without ⊢)",
        "codeLines": ["theorem ... := by", "  rw [...]"],
        "activeLine": 2,
        "accomplished": true
      },
      "options": [
        { "id": "opt-1", "label": "string", "feedbackFa": "string" },
        { "id": "opt-2", "label": "string", "feedbackFa": "string" },
        { "id": "opt-3", "label": "string", "feedbackFa": "string" }
      ],
      "correctOptionId": "opt-1"
    }
  ]
}`;

  if (!retryFeedback) return basePrompt;
  return `${basePrompt}\n\nPREVIOUS OUTPUT FAILED SCHEMA VALIDATION. Fix all errors below and return valid JSON:\n${retryFeedback}`;
}

async function requestOnce(
  ai: GoogleGenAI,
  model: string,
  prompt: string
): Promise<unknown> {
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.4,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  return JSON.parse(text) as unknown;
}

export async function generateDailyChallengeWithRetry(
  recentTitles: readonly string[]
): Promise<GeneratedDailyChallenge> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY.");
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  let lastIssues = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt = buildPrompt(
      recentTitles,
      attempt === 0 ? undefined : lastIssues
    );
    try {
      const raw = await requestOnce(ai, model, prompt);
      const parsed = GeneratedDailyChallengeSchema.safeParse(raw);
      if (parsed.success) {
        return parsed.data;
      }
      lastIssues = parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("\n");
    } catch (err) {
      lastIssues =
        err instanceof Error ? err.message : "Invalid JSON returned.";
    }
  }

  throw new Error(`Failed to generate valid daily challenge: ${lastIssues}`);
}
