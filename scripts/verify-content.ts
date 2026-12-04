import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { checkLeanProof } from "@/engine/lean-checker";
import { parseLeanProof } from "@/engine/lean-checker/parser";
import { PracticeDifficultySchema } from "@/engine/practice-schema";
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
];

const EXERCISES_FILE = path.resolve(
  process.cwd(),
  "supabase/migrations/20261204171000_practice_40_exercises.sql"
);

const StepsArraySchema = z.array(LessonStepSchema);
const ARABIC_CHARS = /[\u064A\u0643]/;
const SURROGATE_EMOJI = /[\uD83C-\uDBFF][\uDC00-\uDFFF]/;

interface ExtractedLesson {
  readonly unitSlug: string;
  readonly slug: string;
  readonly title: string;
  readonly comingSoon: boolean;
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

function extractLessonsFromSql(sql: string): ExtractedLesson[] {
  const regex =
    /\(\s*\(select id from public\.units where slug = '([^']+)'\),\s*'([^']+)',\s*\d+,\s*'([^']+)',\s*'[^']+',\s*'[^']+',\s*\d+,\s*\$json\$([\s\S]*?)\$json\$::jsonb,\s*(true|false),\s*true\s*\)/g;

  const out: ExtractedLesson[] = [];
  for (const match of sql.matchAll(regex)) {
    out.push({
      unitSlug: match[1],
      slug: match[2],
      title: match[3],
      stepsJson: match[4],
      comingSoon: match[5] === "true",
    });
  }
  return out;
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
    allLessons.push(...extractLessonsFromSql(sql));
  }

  const playable = allLessons.filter((l) => !l.comingSoon);
  const upcoming = allLessons.filter((l) => l.comingSoon);

  if (playable.length !== 14) {
    errors.push(`Expected 14 playable lessons (3+6+5), found ${playable.length}.`);
  }
  if (upcoming.length !== 2) {
    errors.push(`Expected 2 upcoming lessons, found ${upcoming.length}.`);
  }

  const seenSlugs = new Set<string>();
  const seenStepIds = new Set<string>();
  let totalSteps = 0;
  let totalCodeWrite = 0;

  for (const lesson of allLessons) {
    if (seenSlugs.has(lesson.slug)) {
      errors.push(`Duplicate lesson slug: ${lesson.slug}`);
    }
    seenSlugs.add(lesson.slug);

    if (lesson.title.includes("`")) {
      errors.push(`Raw backtick in lesson title "${lesson.slug}": ${lesson.title}`);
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

    if (lesson.comingSoon) {
      if (!Array.isArray(rawSteps) || rawSteps.length !== 0) {
        errors.push(`Upcoming lesson "${lesson.slug}" should have empty steps.`);
      }
      console.log(`PASS [lesson:soon] ${lesson.unitSlug}/${lesson.slug}`);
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
          errors.push(`starterCode accomplished unexpectedly in "${lesson.slug}/${step.id}".`);
        }

        const solRes = checkLeanProof(step.solutionCode, step.starterCode);
        if (!solRes.ok || !solRes.accomplished) {
          const detail = solRes.error
            ? `line ${solRes.error.line}: ${solRes.error.detailEn ?? solRes.error.messageFa}`
            : `open goals: ${solRes.goals.map((g) => g.target).join("; ")}`;
          errors.push(`solutionCode failed in "${lesson.slug}/${step.id}": ${detail}`);
        }
      }
    }

    console.log(
      `PASS [lesson:live] ${lesson.unitSlug}/${lesson.slug} — ${steps.length} steps (${codeWriteCount} code-write)`
    );
  }

  console.log(
    `Curriculum summary: ${playable.length} live + ${upcoming.length} upcoming lessons, ${totalSteps} steps, ${totalCodeWrite} verified code-write proofs.\n`
  );
}

function verifyExercises(errors: string[]): void {
  const sql = readFileSync(EXERCISES_FILE, "utf8");
  if (ARABIC_CHARS.test(sql)) {
    errors.push("Arabic char (U+064A/U+0643) in practice exercises SQL.");
  }
  if (SURROGATE_EMOJI.test(sql)) {
    errors.push("Emoji detected in practice exercises SQL.");
  }

  const exercises = extractExercisesFromSql(sql);
  if (exercises.length !== 40) {
    errors.push(`Expected exactly 40 practice exercises, found ${exercises.length}.`);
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

    if (seenTitles.has(ex.title)) errors.push(`Duplicate exercise title: ${ex.title}`);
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

    console.log(`PASS [exercise:${ex.difficulty}] ${ex.slug} (+${ex.xpReward} XP) — ${ex.title}`);
  }

  for (const tier of ["easy", "medium", "hard", "expert"] as const) {
    if (counts[tier] !== 10) {
      errors.push(`Expected 10 exercises for tier "${tier}", found ${counts[tier]}.`);
    }
  }

  console.log(
    `\nExercises summary: ${exercises.length} total (easy=${counts.easy}, medium=${counts.medium}, hard=${counts.hard}, expert=${counts.expert}).`
  );
}

function main(): void {
  const errors: string[] = [];
  verifyCurriculum(errors);
  verifyExercises(errors);

  if (errors.length > 0) {
    console.error(`\nCONTENT VERIFICATION FAILED (${errors.length} errors):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log("\nALL 14 LIVE LESSONS & ALL 40 PRACTICE EXERCISES PASSED 100%!");
}

main();
