import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { LessonStepSchema, type Lesson } from "@/engine/schema";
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
}

export interface LessonWithNext {
  readonly lesson: Lesson;
  readonly nextLesson: { readonly slug: string; readonly title: string } | null;
}

const StepsArraySchema = z.array(LessonStepSchema).min(1);

function createPublicClient() {
  const env = getSupabaseEnv();
  if (!env) return null;
  return createClient<Database>(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getPublishedCurriculum(): Promise<CurriculumOverview> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });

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
        "id, unit_id, slug, order_index, title, short_title, summary, xp_reward, coming_soon"
      )
      .eq("is_published", true)
      .order("order_index", { ascending: true }),
  ]);

  if (unitsRes.error || lessonsRes.error || !unitsRes.data) {
    return { units: [], playableSlugs: [], totalPlayableCount: 0 };
  }

  const lessonsByUnit = new Map<string, CurriculumLessonSummary[]>();
  for (const row of lessonsRes.data ?? []) {
    const list = lessonsByUnit.get(row.unit_id) ?? [];
    list.push({
      id: row.id,
      slug: row.slug,
      unitId: row.unit_id,
      order: row.order_index,
      title: row.title,
      shortTitle: row.short_title || row.title,
      summary: row.summary,
      xpReward: row.xp_reward,
      comingSoon: row.coming_soon,
    });
    lessonsByUnit.set(row.unit_id, list);
  }

  const playableSlugs: string[] = [];
  const units: CurriculumUnitWithLessons[] = unitsRes.data.map((u) => {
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

    return {
      id: u.id,
      slug: u.slug,
      order: u.order_index,
      title: u.title,
      summary: u.summary,
      comingSoon: u.coming_soon,
      lessons: unitLessons,
    };
  });

  return {
    units,
    playableSlugs,
    totalPlayableCount: playableSlugs.length,
  };
}

export async function getPlayableLessonSlugs(): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });

  const overview = await getPublishedCurriculum();
  return [...overview.playableSlugs];
}

export async function getPublishedLessonWithNext(
  slug: string
): Promise<LessonWithNext | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 3600 });

  const supabase = createPublicClient();
  if (!supabase) return null;

  const [lessonRes, overview] = await Promise.all([
    supabase
      .from("lessons")
      .select(
        "id, unit_id, slug, order_index, title, short_title, summary, xp_reward, steps, coming_soon"
      )
      .eq("slug", slug)
      .eq("is_published", true)
      .eq("coming_soon", false)
      .maybeSingle(),
    getPublishedCurriculum(),
  ]);

  const row = lessonRes.data;
  if (lessonRes.error || !row) return null;

  const parentUnit = overview.units.find((u) => u.id === row.unit_id);
  if (!parentUnit || parentUnit.comingSoon) return null;

  const parsedSteps = StepsArraySchema.safeParse(row.steps);
  if (!parsedSteps.success) return null;

  const lesson: Lesson = {
    id: row.id,
    slug: row.slug,
    unitId: row.unit_id,
    title: row.title,
    shortTitle: row.short_title || row.title,
    summary: row.summary,
    order: row.order_index,
    xpReward: row.xp_reward,
    steps: parsedSteps.data,
  };

  const orderedPlayable = overview.units.flatMap((u) =>
    u.comingSoon ? [] : u.lessons.filter((l) => !l.comingSoon)
  );
  const currentIdx = orderedPlayable.findIndex((item) => item.slug === slug);
  const nextItem =
    currentIdx !== -1 && currentIdx + 1 < orderedPlayable.length
      ? orderedPlayable[currentIdx + 1]
      : null;

  return {
    lesson,
    nextLesson: nextItem
      ? { slug: nextItem.slug, title: nextItem.title }
      : null,
  };
}

