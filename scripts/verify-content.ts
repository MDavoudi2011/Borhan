import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { checkLeanProof } from "@/engine/lean-checker";
import { parseLeanProof } from "@/engine/lean-checker/parser";
import { DAILY_CHALLENGE_FALLBACKS } from "@/data/daily-challenge-fallbacks";
import { ONBOARDING_LEVELS } from "@/data/onboarding";
import {
  GeneratedCodingChallengeSchema,
  PracticeDifficultySchema,
  type GeneratedCodingChallenge,
} from "@/engine/practice-schema";
import { LessonStepSchema } from "@/engine/schema";

const CURRICULUM_FILES = [
  path.resolve(
    process.cwd(),
    "supabase/migrations/20261204170000_unit_0_foundations.sql"
  ),
  path.resolve(
    process.cwd(),
    "supabase/migrations/20261204120000_curriculum_v2_units_1_2.sql"
  ),
  path.resolve(
    process.cwd(),
    "supabase/migrations/20261204190000_curriculum_units_3_4_5.sql"
  ),
  path.resolve(
    process.cwd(),
    "supabase/migrations/20261205080000_unit_exams_and_jump_rpc.sql"
  ),
  path.resolve(
    process.cwd(),
    "supabase/migrations/20261205090000_polish_curriculum_summaries.sql"
  ),
];

const EXERCISE_FILES = [
  path.resolve(
    process.cwd(),
    "supabase/migrations/20261204171000_practice_40_exercises.sql"
  ),
  path.resolve(
    process.cwd(),
    "supabase/migrations/20261204193000_practice_units_3_4_5_exercises.sql"
  ),
];

const StepsArraySchema = z.array(LessonStepSchema);
const ARABIC_CHARS = /[\u064A\u0643]/;
const SURROGATE_EMOJI = /[\uD83C-\uDBFF][\uDC00-\uDFFF]/;
const FORBIDDEN_TERM_WORD = /ترم/;

export interface ExtractedLesson {
  readonly unitSlug: string;
  readonly slug: string;
  readonly orderIndex: number;
  readonly title: string;
  readonly comingSoon: boolean;
  readonly lessonKind: "lesson" | "exam";
  readonly stepsJson: string;
}

interface ExtractedExercise {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly statement: string;
  readonly difficulty: string;
  readonly xpReward: number;
  readonly starterCode: string;
  readonly solutionCode: string;
}

export function extractLessonsFromSql(sql: string): ExtractedLesson[] {
  const regex =
    /\(\s*\(select id from public\.units where slug = '([^']+)'\),\s*'([^']+)',\s*(\d+),\s*'([^']+)',\s*'[^']+',\s*'[^']+',\s*\d+,\s*\$json\$([\s\S]*?)\$json\$::jsonb,\s*(true|false),\s*true(?:\s*,\s*'(lesson|exam)')?\s*\)/g;

  const out: ExtractedLesson[] = [];
  for (const match of sql.matchAll(regex)) {
    out.push({
      unitSlug: match[1],
      slug: match[2],
      orderIndex: Number(match[3]),
      title: match[4],
      stepsJson: match[5],
      comingSoon: match[6] === "true",
      lessonKind: match[7] === "exam" ? "exam" : "lesson",
    });
  }
  return out;
}

export function validateLessonKinds(
  lessons: readonly ExtractedLesson[]
): string[] {
  const errors: string[] = [];
  const live = lessons.filter((lesson) => !lesson.comingSoon);
  const liveExams = live.filter((lesson) => lesson.lessonKind === "exam");
  const expectedExamSlugs = [0, 1, 2, 3, 4, 5].map(
    (unit) => `unit-${unit}-exam`
  );

  if (liveExams.length !== 6) {
    errors.push(`Expected exactly 6 live exams, found ${liveExams.length}.`);
  }

  const liveExamSlugs = new Set(liveExams.map((lesson) => lesson.slug));
  for (const slug of expectedExamSlugs) {
    if (!liveExamSlugs.has(slug)) {
      errors.push(`Expected live exam "${slug}" with lesson_kind = 'exam'.`);
    }
  }

  for (const lesson of live) {
    if (lesson.slug.endsWith("-exam") && lesson.lessonKind !== "exam") {
      errors.push(
        `Lesson "${lesson.slug}" is an exam by slug but has lesson_kind '${lesson.lessonKind}'.`
      );
    }
    if (!lesson.slug.endsWith("-exam") && lesson.lessonKind === "exam") {
      errors.push(
        `Non-exam lesson "${lesson.slug}" must not have lesson_kind 'exam'.`
      );
    }
  }

  const examsByUnit = new Map<string, number>();
  for (const exam of liveExams) {
    examsByUnit.set(
      exam.unitSlug,
      (examsByUnit.get(exam.unitSlug) ?? 0) + 1
    );
  }
  for (const unitSlug of [
    "unit-0",
    "unit-1",
    "unit-2",
    "unit-3",
    "unit-4",
    "unit-5",
  ]) {
    const count = examsByUnit.get(unitSlug) ?? 0;
    if (count !== 1) {
      errors.push(
        `Expected exactly 1 live exam in ${unitSlug}, found ${count}.`
      );
    }
  }

  return errors;
}

export function validateLessonOrders(
  lessons: readonly ExtractedLesson[]
): string[] {
  const errors: string[] = [];
  const live = lessons.filter((lesson) => !lesson.comingSoon);
  const placeholders = lessons.filter((lesson) => lesson.comingSoon);

  const liveByUnit = new Map<string, Map<number, string>>();
  for (const lesson of live) {
    let orders = liveByUnit.get(lesson.unitSlug);
    if (!orders) {
      orders = new Map<number, string>();
      liveByUnit.set(lesson.unitSlug, orders);
    }
    const existing = orders.get(lesson.orderIndex);
    if (existing) {
      errors.push(
        `Duplicate live order_index ${lesson.orderIndex} in ${lesson.unitSlug}: "${existing}" and "${lesson.slug}".`
      );
    } else {
      orders.set(lesson.orderIndex, lesson.slug);
    }
  }

  const liveSlugs = new Set(live.map((lesson) => lesson.slug));
  for (const placeholder of placeholders) {
    const conflict = liveByUnit.get(placeholder.unitSlug)?.get(placeholder.orderIndex);
    if (conflict) {
      errors.push(
        `Placeholder lesson "${placeholder.slug}" shares order_index ${placeholder.orderIndex} with live lesson "${conflict}" in ${placeholder.unitSlug}.`
      );
    }
    if (liveSlugs.has(placeholder.slug)) {
      errors.push(
        `Placeholder lesson "${placeholder.slug}" shares a slug with a live lesson.`
      );
    }
  }

  return errors;
}

export function extractIconMapSlugs(source: string): string[] {
  const block = source.match(
    /const LESSON_ICON_MAP: Record<string, LucideIcon> = \{([\s\S]*?)\n\};/
  );
  if (!block) {
    return [];
  }
  const slugs: string[] = [];
  for (const match of block[1].matchAll(/^\s*"([^"]+)":\s*[A-Za-z]/gm)) {
    slugs.push(match[1]);
  }
  return slugs;
}

export function validateReferenceSlugs(
  liveSlugs: readonly string[],
  onboardingSlugs: readonly string[],
  iconSlugs: readonly string[]
): string[] {
  const errors: string[] = [];
  const live = new Set(liveSlugs);
  const icons = new Set(iconSlugs);

  for (const slug of onboardingSlugs) {
    if (!live.has(slug)) {
      errors.push(`Onboarding references unknown lesson slug "${slug}".`);
    }
  }
  for (const slug of iconSlugs) {
    if (!live.has(slug)) {
      errors.push(`Lesson icon map references unknown lesson slug "${slug}".`);
    }
  }
  for (const slug of live) {
    if (!icons.has(slug)) {
      errors.push(`Live lesson "${slug}" has no icon map entry.`);
    }
  }
  return errors;
}

const THEOREM_NAME_RE = /\btheorem\s+([A-Za-z_][A-Za-z0-9_']*)/;

export function extractTheoremName(code: string): string | null {
  const match = THEOREM_NAME_RE.exec(code);
  return match ? match[1] : null;
}

export function validateDailyFallbacks(
  fallbacks: readonly GeneratedCodingChallenge[],
  exercises: readonly { readonly title: string; readonly starterCode: string }[]
): string[] {
  const errors: string[] = [];
  const normalizeTitle = (value: string) => value.trim().replace(/\s+/g, " ");

  const exerciseTitles = new Set(exercises.map((ex) => normalizeTitle(ex.title)));
  const exerciseTheorems = new Set<string>();
  for (const exercise of exercises) {
    const theorem = extractTheoremName(exercise.starterCode);
    if (theorem) exerciseTheorems.add(theorem);
  }

  const fallbackTitles = new Set<string>();
  const fallbackTheorems = new Set<string>();
  const coveredDifficulties = new Set<string>();

  for (const fallback of fallbacks) {
    const parsed = GeneratedCodingChallengeSchema.safeParse(fallback);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(
          `Invalid daily fallback "${fallback.title}" (${issue.path.join(".")}): ${issue.message}`
        );
      }
    } else {
      coveredDifficulties.add(parsed.data.difficulty);
    }

    const title = normalizeTitle(fallback.title);
    if (fallbackTitles.has(title)) {
      errors.push(`Duplicate daily fallback title: ${fallback.title}`);
    }
    fallbackTitles.add(title);
    if (exerciseTitles.has(title)) {
      errors.push(
        `Daily fallback title "${fallback.title}" duplicates a practice exercise title.`
      );
    }

    const theorem = extractTheoremName(fallback.starter_code);
    if (!theorem) {
      errors.push(`Daily fallback "${fallback.title}" has no theorem name.`);
    } else {
      if (fallbackTheorems.has(theorem)) {
        errors.push(`Duplicate daily fallback theorem: ${theorem}`);
      }
      fallbackTheorems.add(theorem);
      if (exerciseTheorems.has(theorem)) {
        errors.push(
          `Daily fallback theorem "${theorem}" duplicates a practice exercise theorem.`
        );
      }
    }

    if (!/\bsorry\b/.test(fallback.starter_code)) {
      errors.push(`Daily fallback "${fallback.title}" is missing sorry.`);
    }

    try {
      parseLeanProof(fallback.starter_code);
    } catch (err) {
      errors.push(
        `Daily fallback starter_code parse failed in "${fallback.title}": ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }

    const starterRes = checkLeanProof(fallback.starter_code, fallback.starter_code);
    if (starterRes.accomplished) {
      errors.push(
        `Daily fallback starter_code accomplished unexpectedly in "${fallback.title}".`
      );
    }

    const solutionRes = checkLeanProof(
      fallback.solution_code,
      fallback.starter_code
    );
    if (!solutionRes.ok || !solutionRes.accomplished) {
      const detail = solutionRes.error
        ? `line ${solutionRes.error.line}: ${solutionRes.error.detailEn ?? solutionRes.error.messageFa}`
        : `open goals: ${solutionRes.goals.map((g) => g.target).join("; ")}`;
      errors.push(
        `Daily fallback solution_code failed in "${fallback.title}": ${detail}`
      );
    }
  }

  for (const tier of ["easy", "medium", "hard", "expert"] as const) {
    if (!coveredDifficulties.has(tier)) {
      errors.push(`Daily fallback pool has no "${tier}" challenge.`);
    }
  }

  return errors;
}

export function extractSummaryUpdateSlugs(
  sql: string,
  table: "units" | "lessons"
): string[] {
  const pattern = new RegExp(
    `update public\\.${table} as [a-z]+\\s+set summary = v\\.summary\\s+from \\(\\s*values([\\s\\S]*?)\\) as v\\(slug, summary\\)`,
    "g"
  );
  const slugs: string[] = [];
  for (const match of sql.matchAll(pattern)) {
    const valueRegex = /\('([^']+)',\s*'[^']*'\)/g;
    for (const valueMatch of match[1].matchAll(valueRegex)) {
      slugs.push(valueMatch[1]);
    }
  }
  return slugs;
}

function reportSummarySlugErrors(
  updated: readonly string[],
  live: ReadonlySet<string>,
  label: "unit" | "lesson",
  file: string,
  errors: string[]
): void {
  const seen = new Set<string>();
  for (const slug of updated) {
    if (seen.has(slug)) {
      errors.push(`Duplicate ${label} summary update for "${slug}" in ${file}.`);
    }
    seen.add(slug);
    if (!live.has(slug)) {
      errors.push(
        `Summary update in ${file} targets unknown ${label} slug "${slug}".`
      );
    }
  }
  for (const slug of live) {
    if (!seen.has(slug)) {
      errors.push(
        `Live ${label} "${slug}" has no summary update in ${file}.`
      );
    }
  }
}

export function validateSummaryMigrationSql(
  sql: string,
  liveLessonSlugs: readonly string[],
  liveUnitSlugs: readonly string[],
  fileName: string
): string[] {
  const errors: string[] = [];
  const unitSlugs = extractSummaryUpdateSlugs(sql, "units");
  const lessonSlugs = extractSummaryUpdateSlugs(sql, "lessons");
  if (unitSlugs.length > 0) {
    reportSummarySlugErrors(
      unitSlugs,
      new Set(liveUnitSlugs),
      "unit",
      fileName,
      errors
    );
  }
  if (lessonSlugs.length > 0) {
    reportSummarySlugErrors(
      lessonSlugs,
      new Set(liveLessonSlugs),
      "lesson",
      fileName,
      errors
    );
  }
  return errors;
}

function extractExercisesFromSql(sql: string): ExtractedExercise[] {
  const regex =
    /\(\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*\$stmt\$([\s\S]*?)\$stmt\$,\s*'([^']+)',\s*array\[[^\]]+\],\s*(\d+),\s*\$code\$([\s\S]*?)\$code\$,\s*\$sol\$([\s\S]*?)\$sol\$,\s*null,\s*true,/g;

  const out: ExtractedExercise[] = [];
  for (const match of sql.matchAll(regex)) {
    out.push({
      slug: match[1],
      title: match[2],
      summary: match[3],
      statement: match[4],
      difficulty: match[5],
      xpReward: Number(match[6]),
      starterCode: match[7],
      solutionCode: match[8],
    });
  }
  return out;
}

function verifyCurriculum(errors: string[]): void {
  const allLessons: ExtractedLesson[] = [];

  for (const file of CURRICULUM_FILES) {
    const sql = readFileSync(file, "utf8");
    if (ARABIC_CHARS.test(sql)) {
      errors.push(`Arabic char (U+064A/U+0643) in ${path.basename(file)}`);
    }
    if (SURROGATE_EMOJI.test(sql)) {
      errors.push(`Emoji detected in ${path.basename(file)}`);
    }
    if (FORBIDDEN_TERM_WORD.test(sql)) {
      errors.push(`Forbidden word "ترم" found in ${path.basename(file)}`);
    }
    allLessons.push(...extractLessonsFromSql(sql));
  }

  const playable = allLessons.filter((l) => !l.comingSoon);
  const retiredPlaceholders = allLessons.filter((l) => l.comingSoon);

  if (playable.length !== 31) {
    errors.push(
      `Expected 31 playable lessons across Units 0-5 (25 lessons + 6 unit exams), found ${playable.length}.`
    );
  }

  errors.push(...validateLessonKinds(allLessons));
  errors.push(...validateLessonOrders(allLessons));

  const liveLessonSlugs = playable.map((lesson) => lesson.slug);
  const liveUnitSlugs = [...new Set(playable.map((lesson) => lesson.unitSlug))];

  const onboardingSlugs = ONBOARDING_LEVELS.flatMap((level) =>
    [level.targetLessonSlug, level.fallbackLessonSlug].filter(
      (slug): slug is string => slug !== null
    )
  );
  const iconSource = readFileSync(
    path.resolve(
      process.cwd(),
      "src/app/(app)/learn/_components/lesson-icons.tsx"
    ),
    "utf8"
  );
  errors.push(
    ...validateReferenceSlugs(
      liveLessonSlugs,
      onboardingSlugs,
      extractIconMapSlugs(iconSource)
    )
  );

  let summaryUnitUpdates = 0;
  let summaryLessonUpdates = 0;
  for (const file of CURRICULUM_FILES) {
    const sql = readFileSync(file, "utf8");
    const unitSlugs = extractSummaryUpdateSlugs(sql, "units");
    const lessonSlugs = extractSummaryUpdateSlugs(sql, "lessons");
    summaryUnitUpdates += unitSlugs.length;
    summaryLessonUpdates += lessonSlugs.length;
    errors.push(
      ...validateSummaryMigrationSql(
        sql,
        liveLessonSlugs,
        liveUnitSlugs,
        path.basename(file)
      )
    );
  }
  if (summaryUnitUpdates === 0) {
    errors.push("No unit summary update migration found.");
  }
  if (summaryLessonUpdates === 0) {
    errors.push("No lesson summary update migration found.");
  }

  const seenSlugs = new Set<string>();
  const seenStepIds = new Set<string>();
  let totalSteps = 0;
  let totalCodeWrite = 0;

  for (const lesson of playable) {
    if (seenSlugs.has(lesson.slug)) {
      errors.push(`Duplicate lesson slug: ${lesson.slug}`);
    }
    seenSlugs.add(lesson.slug);

    if (lesson.title.includes("`")) {
      errors.push(
        `Raw backtick in lesson title "${lesson.slug}": ${lesson.title}`
      );
    }

    let rawSteps: unknown;
    try {
      rawSteps = JSON.parse(lesson.stepsJson);
    } catch (err) {
      errors.push(
        `Invalid JSON in lesson "${lesson.slug}": ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }

    const parsed = StepsArraySchema.safeParse(rawSteps);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(
          `Schema error in "${lesson.slug}" (${issue.path.join(".")}): ${issue.message}`
        );
      }
      continue;
    }

    const steps = parsed.data;
    totalSteps += steps.length;
    let codeWriteCount = 0;

    for (const step of steps) {
      if (seenStepIds.has(step.id)) {
        errors.push(`Duplicate step id "${step.id}" in "${lesson.slug}".`);
      }
      seenStepIds.add(step.id);

      if (step.title.includes("`")) {
        errors.push(`Raw backtick in step title "${step.id}": ${step.title}`);
      }

      if (step.type === "code-write") {
        totalCodeWrite++;
        codeWriteCount++;

        try {
          parseLeanProof(step.starterCode);
        } catch (err) {
          errors.push(
            `starterCode parse failed in "${lesson.slug}/${step.id}": ${err instanceof Error ? err.message : String(err)}`
          );
          continue;
        }

        const starterRes = checkLeanProof(step.starterCode, step.starterCode);
        if (starterRes.accomplished) {
          errors.push(
            `starterCode accomplished unexpectedly in "${lesson.slug}/${step.id}".`
          );
        }

        const solRes = checkLeanProof(step.solutionCode, step.starterCode);
        if (!solRes.ok || !solRes.accomplished) {
          const detail = solRes.error
            ? `line ${solRes.error.line}: ${solRes.error.detailEn ?? solRes.error.messageFa}`
            : `open goals: ${solRes.goals.map((g) => g.target).join("; ")}`;
          errors.push(
            `solutionCode failed in "${lesson.slug}/${step.id}": ${detail}`
          );
        }
      }
    }

    console.log(
      `PASS [lesson:live] ${lesson.unitSlug}/${lesson.slug} — ${steps.length} steps (${codeWriteCount} code-write)`
    );
  }

  console.log(
    `Curriculum summary: ${playable.length} live lessons (${retiredPlaceholders.length} legacy placeholders retired), ${totalSteps} steps, ${totalCodeWrite} verified code-write proofs.\n`
  );
}

function verifyAlphaRenaming(errors: string[]): void {
  const alphaTests: readonly {
    readonly name: string;
    readonly starter: string;
    readonly proof: string;
  }[] = [
    {
      name: "induction-alpha (d, hd)",
      starter: "theorem zadd (n : Nat) : 0 + n = n := by\n  sorry",
      proof:
        "theorem zadd (n : Nat) : 0 + n = n := by\n  induction n with\n  | zero => rfl\n  | succ d hd =>\n    rw [Nat.add_succ, hd]",
    },
    {
      name: "induction-mul-alpha (m, hm)",
      starter: "theorem zmul (n : Nat) : 0 * n = 0 := by\n  sorry",
      proof:
        "theorem zmul (n : Nat) : 0 * n = 0 := by\n  induction n with\n  | zero => rfl\n  | succ m hm =>\n    rw [Nat.mul_succ, Nat.add_zero]\n    exact hm",
    },
    {
      name: "rcases-or-alpha (leftCase | rightCase)",
      starter: "theorem oswap (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by\n  sorry",
      proof:
        "theorem oswap (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by\n  rcases h with leftCase | rightCase\n  · right; exact leftCase\n  · left; exact rightCase",
    },
    {
      name: "rcases-iff-alpha (fwd, bwd)",
      starter: "theorem iswap (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by\n  sorry",
      proof:
        "theorem iswap (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by\n  rcases h with ⟨fwd, bwd⟩\n  constructor\n  · exact bwd\n  · exact fwd",
    },
    {
      name: "rcases-exists-use-alpha (w, hw)",
      starter:
        "theorem exshift (h : ∃ n : Nat, n + 0 = 5) : ∃ m : Nat, m = 5 := by\n  sorry",
      proof:
        "theorem exshift (h : ∃ n : Nat, n + 0 = 5) : ∃ m : Nat, m = 5 := by\n  rcases h with ⟨w, hw⟩\n  use w\n  rw [Nat.add_zero] at hw\n  exact hw",
    },
    {
      name: "have-by-alpha (midStep)",
      starter:
        "theorem hchain (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  sorry",
      proof:
        "theorem hchain (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  have midStep : Q := by\n    apply hpq\n    exact hp\n  exact hqr midStep",
    },
    {
      name: "have-inline-alpha (localFact)",
      starter:
        "theorem hinline (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  sorry",
      proof:
        "theorem hinline (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  have localFact : Q := hpq hp\n  exact hqr localFact",
    },
    {
      name: "negation-contradiction",
      starter:
        "theorem negexp (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by\n  sorry",
      proof:
        "theorem negexp (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by\n  contradiction",
    },
  ];

  for (const tc of alphaTests) {
    const res = checkLeanProof(tc.proof, tc.starter);
    if (!res.ok || !res.accomplished) {
      errors.push(
        `Alpha-renaming test "${tc.name}" failed: ${res.error?.messageFa ?? "open goals"}`
      );
    } else {
      console.log(`PASS [alpha] ${tc.name}`);
    }
  }
  console.log("");
}

function verifyExercises(errors: string[]): void {
  const exercises: ExtractedExercise[] = [];

  for (const file of EXERCISE_FILES) {
    const sql = readFileSync(file, "utf8");
    if (ARABIC_CHARS.test(sql)) {
      errors.push(`Arabic char (U+064A/U+0643) in ${path.basename(file)}.`);
    }
    if (SURROGATE_EMOJI.test(sql)) {
      errors.push(`Emoji detected in ${path.basename(file)}.`);
    }
    if (FORBIDDEN_TERM_WORD.test(sql)) {
      errors.push(`Forbidden word "ترم" found in ${path.basename(file)}.`);
    }
    exercises.push(...extractExercisesFromSql(sql));
  }

  if (exercises.length !== 60) {
    errors.push(
      `Expected exactly 60 practice exercises (15 per tier), found ${exercises.length}.`
    );
  }

  const counts: Record<string, number> = {
    easy: 0,
    medium: 0,
    hard: 0,
    expert: 0,
  };
  const seenSlugs = new Set<string>();
  const seenTitles = new Set<string>();

  for (const ex of exercises) {
    if (seenSlugs.has(ex.slug)) errors.push(`Duplicate exercise slug: ${ex.slug}`);
    seenSlugs.add(ex.slug);

    if (seenTitles.has(ex.title)) {
      errors.push(`Duplicate exercise title: ${ex.title}`);
    }
    seenTitles.add(ex.title);

    const diffCheck = PracticeDifficultySchema.safeParse(ex.difficulty);
    if (!diffCheck.success) {
      errors.push(`Invalid difficulty "${ex.difficulty}" in "${ex.slug}".`);
    } else {
      counts[diffCheck.data] = (counts[diffCheck.data] ?? 0) + 1;
    }

    if (!ex.statement.includes("$")) {
      errors.push(`Statement missing LaTeX ($...$) in "${ex.slug}".`);
    }

    if (!/\bsorry\b/.test(ex.starterCode)) {
      errors.push(`starter_code missing sorry in "${ex.slug}".`);
    }

    try {
      parseLeanProof(ex.starterCode);
    } catch (err) {
      errors.push(
        `starter_code parse failed in "${ex.slug}": ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }

    const starterRes = checkLeanProof(ex.starterCode, ex.starterCode);
    if (starterRes.accomplished) {
      errors.push(`starter_code accomplished without proof in "${ex.slug}".`);
    }

    const solRes = checkLeanProof(ex.solutionCode, ex.starterCode);
    if (!solRes.ok || !solRes.accomplished) {
      const detail = solRes.error
        ? `line ${solRes.error.line}: ${solRes.error.detailEn ?? solRes.error.messageFa}`
        : `open goals: ${solRes.goals.map((g) => g.target).join("; ")}`;
      errors.push(`solution_code failed lean-checker in "${ex.slug}": ${detail}`);
      continue;
    }

    console.log(
      `PASS [exercise:${ex.difficulty}] ${ex.slug} (+${ex.xpReward} XP) — ${ex.title}`
    );
  }

  for (const tier of ["easy", "medium", "hard", "expert"] as const) {
    if (counts[tier] !== 15) {
      errors.push(`Expected 15 exercises for tier "${tier}", found ${counts[tier]}.`);
    }
  }

  const fallbackErrors = validateDailyFallbacks(
    DAILY_CHALLENGE_FALLBACKS,
    exercises
  );
  errors.push(...fallbackErrors);
  if (fallbackErrors.length === 0) {
    console.log(
      `PASS [daily-fallbacks] ${DAILY_CHALLENGE_FALLBACKS.length} verified fallback challenges`
    );
  }

  console.log(
    `\nExercises summary: ${exercises.length} total (easy=${counts.easy}, medium=${counts.medium}, hard=${counts.hard}, expert=${counts.expert}).`
  );
}

export function collectContentErrors(): string[] {
  const errors: string[] = [];
  verifyCurriculum(errors);
  verifyAlphaRenaming(errors);
  verifyExercises(errors);
  return errors;
}

function main(): void {
  const errors = collectContentErrors();

  if (errors.length > 0) {
    console.error(`\nCONTENT VERIFICATION FAILED (${errors.length} errors):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    "\nALL 31 LIVE LESSONS (UNITS 0-5 + EXAMS), 8 ALPHA-RENAMING CHECKS & ALL 60 PRACTICE EXERCISES PASSED 100%!"
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
