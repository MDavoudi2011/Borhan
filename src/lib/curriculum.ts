import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  LessonStepSchema,
  type Lesson,
  type LessonStep,
} from "@/engine/schema";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/types";

export interface CurriculumLessonSummary {
  readonly id: string;
  readonly slug: string;
  readonly unitId: string;
  readonly order: number;
  readonly title: string;
  readonly shortTitle: string;
  readonly summary: string;
  readonly xpReward: number;
  readonly isExam: boolean;
  readonly comingSoon: boolean;
}

export interface CurriculumUnitWithLessons {
  readonly id: string;
  readonly slug: string;
  readonly order: number;
  readonly title: string;
  readonly summary: string;
  readonly comingSoon: boolean;
  readonly lessons: readonly CurriculumLessonSummary[];
}

export interface CurriculumOverview {
  readonly units: readonly CurriculumUnitWithLessons[];
  readonly playableSlugs: readonly string[];
  readonly totalPlayableCount: number;
  readonly loadError?: boolean;
}

export interface LessonWithNext {
  readonly lesson: Lesson;
  readonly nextLesson: { readonly slug: string; readonly title: string } | null;
}

export type LessonLoadResult =
  | { readonly status: "ok"; readonly data: LessonWithNext }
  | { readonly status: "not-found" }
  | { readonly status: "error" };

const UnitRowSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  order_index: z.number().int(),
  title: z.string().min(1),
  summary: z.string(),
  coming_soon: z.boolean(),
});

const LessonSummaryRowSchema = z.object({
  id: z.string().min(1),
  unit_id: z.string().min(1),
  slug: z.string().min(1),
  order_index: z.number().int(),
  title: z.string().min(1),
  short_title: z.string().nullable().optional(),
  summary: z.string(),
  xp_reward: z.number().int().nonnegative(),
  lesson_kind: z.enum(["lesson", "exam"]).optional(),
  coming_soon: z.boolean(),
});

const LessonDetailRowSchema = LessonSummaryRowSchema.extend({
  steps: z.unknown(),
});

type PublicSupabaseClient = ReturnType<typeof createClient<Database>>;

let clientForTests: PublicSupabaseClient | null = null;

export function setCurriculumClientForTests(client: PublicSupabaseClient | null) {
  clientForTests = client;
}

function createPublicClient() {
  if (clientForTests) return clientForTests;
  const env = getSupabaseEnv();
  if (!env) return null;
  return createClient<Database>(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function parseValidLessonSteps(
  rawSteps: unknown,
  lessonSlug: string
): LessonStep[] {
  if (!Array.isArray(rawSteps)) {
    console.error("[curriculum] Lesson steps payload is not an array", {
      slug: lessonSlug,
    });
    return [];
  }

  const validSteps: LessonStep[] = [];
  for (let idx = 0; idx < rawSteps.length; idx += 1) {
    const parsed = LessonStepSchema.safeParse(rawSteps[idx]);
    if (parsed.success) {
      validSteps.push(parsed.data);
    } else {
      console.error("[curriculum] Skipping invalid lesson step", {
        slug: lessonSlug,
        stepIndex: idx,
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      });
    }
  }

  return validSteps;
}

async function fetchPublishedCurriculumCached(): Promise<CurriculumOverview> {
  "use cache";
  if (!clientForTests) {
    try {
      cacheLife({ stale: 30, revalidate: 30, expire: 300 });
    } catch {
      // Outside the Next.js cacheComponents runtime (unit tests).
    }
  }

  const supabase = createPublicClient();
  if (!supabase) {
    return { units: [], playableSlugs: [], totalPlayableCount: 0 };
  }

  const [unitsRes, lessonsRes] = await Promise.all([
    supabase
      .from("units")
      .select("id, slug, order_index, title, summary, coming_soon")
      .eq("is_published", true)
      .order("order_index", { ascending: true }),
    supabase
      .from("lessons")
      .select(
        "id, unit_id, slug, order_index, title, short_title, summary, xp_reward, lesson_kind, coming_soon"
      )
      .eq("is_published", true)
      .order("order_index", { ascending: true }),
  ]);

  if (unitsRes.error || lessonsRes.error || !unitsRes.data || !lessonsRes.data) {
    throw new Error(
      `Failed to fetch curriculum: ${unitsRes.error?.message ?? lessonsRes.error?.message ?? "no data"}`
    );
  }

  const lessonsByUnit = new Map<string, CurriculumLessonSummary[]>();
  for (const rawLesson of lessonsRes.data ?? []) {
    const parsedLesson = LessonSummaryRowSchema.safeParse(rawLesson);
    if (!parsedLesson.success) {
      console.error("[curriculum] Skipping invalid lesson summary row", {
        issues: parsedLesson.error.issues,
      });
      continue;
    }

    const row = parsedLesson.data;
    const list = lessonsByUnit.get(row.unit_id) ?? [];
    list.push({
      id: row.id,
      slug: row.slug,
      unitId: row.unit_id,
      order: row.order_index,
      title: row.title,
      shortTitle: row.short_title?.trim() || row.title,
      summary: row.summary,
      xpReward: row.xp_reward,
      isExam: row.lesson_kind === "exam",
      comingSoon: row.coming_soon,
    });
    lessonsByUnit.set(row.unit_id, list);
  }

  const playableSlugs: string[] = [];
  const units: CurriculumUnitWithLessons[] = [];

  for (const rawUnit of unitsRes.data) {
    const parsedUnit = UnitRowSchema.safeParse(rawUnit);
    if (!parsedUnit.success) {
      console.error("[curriculum] Skipping invalid unit row", {
        issues: parsedUnit.error.issues,
      });
      continue;
    }

    const u = parsedUnit.data;
    const unitLessons = (lessonsByUnit.get(u.id) ?? []).map((lesson) => ({
      ...lesson,
      comingSoon: u.coming_soon || lesson.comingSoon,
    }));

    if (!u.coming_soon) {
      for (const lesson of unitLessons) {
        if (!lesson.comingSoon) {
          playableSlugs.push(lesson.slug);
        }
      }
    }

    units.push({
      id: u.id,
      slug: u.slug,
      order: u.order_index,
      title: u.title,
      summary: u.summary,
      comingSoon: u.coming_soon,
      lessons: unitLessons,
    });
  }

  return {
    units,
    playableSlugs,
    totalPlayableCount: playableSlugs.length,
  };
}

export async function getPublishedCurriculum(): Promise<CurriculumOverview> {
  try {
    return await fetchPublishedCurriculumCached();
  } catch (err) {
    console.error("[curriculum] getPublishedCurriculum failed:", err);
    return {
      units: [],
      playableSlugs: [],
      totalPlayableCount: 0,
      loadError: true,
    };
  }
}

export async function getPlayableLessonSlugs(): Promise<string[]> {
  const overview = await getPublishedCurriculum();
  return [...overview.playableSlugs];
}

async function fetchPublishedLessonCached(
  slug: string
): Promise<LessonWithNext | null> {
  "use cache";
  if (!clientForTests) {
    try {
      cacheLife({ stale: 30, revalidate: 30, expire: 300 });
    } catch {
      // Outside the Next.js cacheComponents runtime (unit tests).
    }
  }

  const supabase = createPublicClient();
  if (!supabase) return null;

  const lessonRes = await supabase
    .from("lessons")
    .select(
      "id, unit_id, slug, order_index, title, short_title, summary, xp_reward, lesson_kind, steps, coming_soon"
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .eq("coming_soon", false)
    .maybeSingle();

  if (lessonRes.error) {
    throw new Error(
      `Failed to fetch lesson "${slug}": ${lessonRes.error.message}`
    );
  }

  if (!lessonRes.data) return null;

  const parsedRow = LessonDetailRowSchema.safeParse(lessonRes.data);
  if (!parsedRow.success) {
    console.error("[curriculum] Invalid lesson row metadata", {
      slug,
      issues: parsedRow.error.issues,
    });
    return null;
  }

  const row = parsedRow.data;

  const unitRes = await supabase
    .from("units")
    .select("id, coming_soon, is_published")
    .eq("id", row.unit_id)
    .eq("is_published", true)
    .maybeSingle();

  if (unitRes.error) {
    throw new Error(
      `Failed to fetch parent unit for lesson "${slug}": ${unitRes.error.message}`
    );
  }

  if (!unitRes.data || unitRes.data.coming_soon) return null;

  const validSteps = parseValidLessonSteps(row.steps, row.slug);
  if (validSteps.length === 0) {
    console.error("[curriculum] Lesson has zero valid steps after parsing", {
      slug: row.slug,
    });
    return null;
  }

  const lesson: Lesson = {
    id: row.id,
    slug: row.slug,
    unitId: row.unit_id,
    title: row.title,
    shortTitle: row.short_title?.trim() || row.title,
    summary: row.summary,
    order: row.order_index,
    xpReward: row.xp_reward,
    isExam: row.lesson_kind === "exam",
    steps: validSteps,
  };

  let nextLesson: { readonly slug: string; readonly title: string } | null =
    null;
  try {
    const overview = await fetchPublishedCurriculumCached();
    const orderedPlayable = overview.units.flatMap((u) =>
      u.comingSoon ? [] : u.lessons.filter((l) => !l.comingSoon)
    );
    const currentIdx = orderedPlayable.findIndex((item) => item.slug === slug);
    const nextItem =
      currentIdx !== -1 && currentIdx + 1 < orderedPlayable.length
        ? orderedPlayable[currentIdx + 1]
        : null;
    if (nextItem) {
      nextLesson = { slug: nextItem.slug, title: nextItem.title };
    }
  } catch (err) {
    console.error("[curriculum] Failed to resolve nextLesson:", err);
  }

  return { lesson, nextLesson };
}

export async function getPublishedLessonResult(
  slug: string
): Promise<LessonLoadResult> {
  try {
    const data = await fetchPublishedLessonCached(slug);
    if (!data) return { status: "not-found" };
    return { status: "ok", data };
  } catch (err) {
    console.error("[curriculum] getPublishedLessonResult failed:", {
      slug,
      err,
    });
    return { status: "error" };
  }
}

export async function getPublishedLessonWithNext(
  slug: string
): Promise<LessonWithNext | null> {
  const result = await getPublishedLessonResult(slug);
  return result.status === "ok" ? result.data : null;
}
