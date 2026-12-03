import { timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { generateDailyChallengeWithRetry } from "@/lib/ai/generate-daily-challenge";
import { getTehranDateString } from "@/lib/date";
import { createAdminClient } from "@/lib/supabase/admin";

const DAILY_XP_REWARD = 50;

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret) return false;

  const authHeader = request.headers.get("authorization") ?? "";
  const expectedHeader = `Bearer ${expectedSecret}`;

  const a = Buffer.from(authHeader);
  const b = Buffer.from(expectedHeader);
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      return NextResponse.json(
        { error: "Failed to check existing daily challenge." },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json({
        status: "already_exists",
        challengeDate,
        id: existing.id,
        title: existing.title,
      });
    }

    const { data: recentRows } = await admin
      .from("daily_challenges")
      .select("title")
      .order("challenge_date", { ascending: false })
      .limit(7);

    const recentTitles = (recentRows ?? []).map((row) => row.title);
    const generated = await generateDailyChallengeWithRetry(recentTitles);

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
      return NextResponse.json(
        { error: "Failed to save generated daily challenge." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        status: "created",
        id: inserted.id,
        challengeDate: inserted.challenge_date,
        title: inserted.title,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Daily challenge generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
