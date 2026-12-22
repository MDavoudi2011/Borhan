import { timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { generateDailyChallengeWithRetry } from "@/lib/ai/generate-daily-challenge";
import { getTehranDateString } from "@/lib/date";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const DAILY_XP_REWARD = 50;
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (!expectedSecret) {
    console.error("[cron/daily-challenge] CRON_SECRET is not configured.");
    return false;
  }

  const authHeader = (request.headers.get("authorization") ?? "").trim();
  const expectedHeader = `Bearer ${expectedSecret}`;

  const a = Buffer.from(authHeader);
  const b = Buffer.from(expectedHeader);
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    console.error("[cron/daily-challenge] Unauthorized cron invocation rejected.");
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const challengeDate = getTehranDateString();
    const admin = createAdminClient();

    const { data: existing, error: existingError } = await admin
      .from("daily_challenges")
      .select("id, title")
      .eq("challenge_date", challengeDate)
      .maybeSingle();

    if (existingError) {
      console.error("[cron/daily-challenge] DB lookup error", {
        challengeDate,
        error: existingError.message,
      });
      return NextResponse.json(
        { error: "Failed to check existing daily challenge." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    if (existing) {
      console.info("[cron/daily-challenge] Challenge already exists", {
        challengeDate,
        id: existing.id,
      });
      return NextResponse.json(
        {
          status: "already_exists",
          challengeDate,
          id: existing.id,
          title: existing.title,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    const { data: recentRows } = await admin
      .from("daily_challenges")
      .select("title")
      .order("challenge_date", { ascending: false })
      .limit(14);

    const recentTitles = (recentRows ?? []).map((row) => row.title);
    const result = await generateDailyChallengeWithRetry(
      recentTitles,
      challengeDate
    );
    const generated = result.challenge;

    const { data: inserted, error: insertError } = await admin
      .from("daily_challenges")
      .insert({
        challenge_date: challengeDate,
        title: generated.title,
        summary: generated.summary,
        statement: generated.statement,
        difficulty: generated.difficulty,
        xp_reward: DAILY_XP_REWARD,
        starter_code: generated.starter_code,
        solution_code: generated.solution_code,
        steps: null,
      })
      .select("id, title, challenge_date")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        const { data: concurrentExisting } = await admin
          .from("daily_challenges")
          .select("id, title, challenge_date")
          .eq("challenge_date", challengeDate)
          .maybeSingle();
        if (concurrentExisting) {
          console.info("[cron/daily-challenge] Concurrent invocation inserted challenge", {
            challengeDate,
            id: concurrentExisting.id,
          });
          return NextResponse.json(
            {
              status: "already_exists",
              challengeDate: concurrentExisting.challenge_date,
              id: concurrentExisting.id,
              title: concurrentExisting.title,
            },
            { headers: NO_STORE_HEADERS }
          );
        }
      }
      console.error("[cron/daily-challenge] DB insert failed", {
        challengeDate,
        source: result.source,
        error: insertError.message,
      });
      return NextResponse.json(
        { error: "Failed to save generated daily challenge." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    console.info("[cron/daily-challenge] Daily challenge created", {
      challengeDate: inserted.challenge_date,
      id: inserted.id,
      title: inserted.title,
      source: result.source,
      modelUsed: result.modelUsed,
      attempts: result.attempts,
    });

    return NextResponse.json(
      {
        status: "created",
        id: inserted.id,
        challengeDate: inserted.challenge_date,
        title: inserted.title,
        source: result.source,
        modelUsed: result.modelUsed,
        attempts: result.attempts,
      },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Daily challenge generation failed.";
    console.error("[cron/daily-challenge] Unhandled error", { error: message });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
