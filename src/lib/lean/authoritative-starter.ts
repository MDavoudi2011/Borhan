import { createClient } from "@supabase/supabase-js";
import { LessonStepSchema } from "@/engine/schema";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/types";
import type { CheckRequest } from "@/lib/lean/check-request";

export type StarterLookup =
  | { readonly status: "ok"; readonly starterCode: string }
  | { readonly status: "not-found" }
  | { readonly status: "unavailable" };

export function extractLessonStepStarter(
  stepsRaw: unknown,
  stepId: string
): string | null {
  if (!Array.isArray(stepsRaw)) return null;
  for (const raw of stepsRaw) {
    const parsed = LessonStepSchema.safeParse(raw);
    if (!parsed.success) continue;
    if (parsed.data.id === stepId && parsed.data.type === "code-write") {
      return parsed.data.starterCode;
    }
  }
  return null;
}

export async function resolveAuthoritativeStarter(
  request: Pick<CheckRequest, "mode" | "slug" | "stepId" | "challengeId">
): Promise<StarterLookup> {
  if (request.mode === "community") {
    return { status: "ok", starterCode: "" };
  }

  const env = getSupabaseEnv();
  if (!env) return { status: "unavailable" };

  const supabase = createClient<Database>(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (request.mode === "lesson") {
    if (!request.slug || !request.stepId) return { status: "not-found" };
    const { data, error } = await supabase
      .from("lessons")
      .select("steps")
      .eq("slug", request.slug)
      .eq("is_published", true)
      .eq("coming_soon", false)
      .maybeSingle();
    if (error) return { status: "unavailable" };
    if (!data) return { status: "not-found" };
    const starterCode = extractLessonStepStarter(data.steps, request.stepId);
    return starterCode
      ? { status: "ok", starterCode }
      : { status: "not-found" };
  }

  if (request.slug) {
    const { data, error } = await supabase
      .from("practice_exercises")
      .select("starter_code")
      .eq("slug", request.slug)
      .eq("is_published", true)
      .maybeSingle();
    if (error) return { status: "unavailable" };
    return data?.starter_code
      ? { status: "ok", starterCode: data.starter_code }
      : { status: "not-found" };
  }

  if (request.challengeId) {
    const { data, error } = await supabase
      .from("daily_challenges")
      .select("starter_code")
      .eq("id", request.challengeId)
      .maybeSingle();
    if (error) return { status: "unavailable" };
    return data?.starter_code
      ? { status: "ok", starterCode: data.starter_code }
      : { status: "not-found" };
  }

  return { status: "not-found" };
}
