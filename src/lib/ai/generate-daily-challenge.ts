import { GoogleGenAI } from "@google/genai";
import { checkLeanProof } from "@/engine/lean-checker";
import { parseLeanProof } from "@/engine/lean-checker/parser";
import {
  GeneratedCodingChallengeSchema,
  type GeneratedCodingChallenge,
} from "@/engine/practice-schema";

const DEFAULT_MODEL = "gemini-2.5-flash";

function buildPrompt(recentTitles: readonly string[], retryFeedback?: string): string {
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
- Avoid repeating these recent daily challenge titles:
${avoidList}

OUTPUT ONLY RAW JSON (no markdown fences):
{
  "title": "string (Persian, 2-5 words)",
  "summary": "string (Persian, 1 crisp line)",
  "statement": "string (Persian + standard LaTeX math, zero hints)",
  "difficulty": "easy" | "medium" | "hard",
  "starter_code": "theorem ... := by\\n  sorry",
  "solution_code": "theorem ... := by\\n  ..."
}`;

  if (!retryFeedback) return basePrompt;
  return `${basePrompt}\n\nPREVIOUS ATTEMPT FAILED VERIFICATION. Fix the errors below and return valid JSON:\n${retryFeedback}`;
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
  if (!text) throw new Error("Gemini returned an empty response.");
  return JSON.parse(text) as unknown;
}

function verifyGeneratedChallenge(candidate: GeneratedCodingChallenge): string | null {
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

export async function generateDailyChallengeWithRetry(
  recentTitles: readonly string[]
): Promise<GeneratedCodingChallenge> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY.");

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  let lastFeedback = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt = buildPrompt(
      recentTitles,
      attempt === 0 ? undefined : lastFeedback
    );
    try {
      const raw = await requestOnce(ai, model, prompt);
      const parsed = GeneratedCodingChallengeSchema.safeParse(raw);
      if (!parsed.success) {
        lastFeedback = parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("\n");
        continue;
      }

      const verifyError = verifyGeneratedChallenge(parsed.data);
      if (!verifyError) {
        return parsed.data;
      }
      lastFeedback = verifyError;
    } catch (err) {
      lastFeedback = err instanceof Error ? err.message : "Invalid JSON response.";
    }
  }

  throw new Error(`Failed to generate verified daily challenge: ${lastFeedback}`);
}
