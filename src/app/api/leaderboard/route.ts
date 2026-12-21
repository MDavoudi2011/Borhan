import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type {
  LeaderboardCategory,
  LeaderboardCategoryEntryRow,
} from "@/lib/supabase/types";

function parseCategory(raw: string | null): LeaderboardCategory {
  if (raw === "streak" || raw === "community") return raw;
  return "xp";
}

function parseLimit(raw: string | null): number {
  if (raw === null || raw.trim() === "") return 50;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 50;
  return Math.max(1, Math.min(Math.floor(num), 100));
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const category = parseCategory(url.searchParams.get("category"));
    const limit = parseLimit(url.searchParams.get("limit"));

    const admin = createAdminClient();
    const [user, profilesRes, postsRes, answersRes] = await Promise.all([
      getAuthenticatedUser().catch(() => null),
      admin
        .from("profiles")
        .select("id, display_name, avatar_url, xp, streak, reputation, created_at"),
      admin.from("forum_posts").select("author_id"),
      admin.from("forum_answers").select("author_id"),
    ]);

    if (profilesRes.error) {
      return NextResponse.json(
        { error: "دریافت اطلاعات رتبه‌بندی ناموفق بود." },
        { status: 500 }
      );
    }

    const postCounts = new Map<string, number>();
    for (const row of postsRes.data ?? []) {
      postCounts.set(row.author_id, (postCounts.get(row.author_id) ?? 0) + 1);
    }

    const answerCounts = new Map<string, number>();
    for (const row of answersRes.data ?? []) {
      answerCounts.set(
        row.author_id,
        (answerCounts.get(row.author_id) ?? 0) + 1
      );
    }

    const enriched = (profilesRes.data ?? []).map((p) => ({
      user_id: p.id,
      display_name: p.display_name,
      avatar_url: p.avatar_url,
      xp: p.xp,
      streak: p.streak,
      reputation: p.reputation,
      posts_count: postCounts.get(p.id) ?? 0,
      answers_count: answerCounts.get(p.id) ?? 0,
      created_at: p.created_at,
    }));

    enriched.sort((a, b) => {
      if (category === "streak") {
        return (
          b.streak - a.streak ||
          b.xp - a.xp ||
          a.created_at.localeCompare(b.created_at)
        );
      }
      if (category === "community") {
        const contribDiff =
          b.answers_count + b.posts_count - (a.answers_count + a.posts_count);
        return (
          b.reputation - a.reputation ||
          contribDiff ||
          b.xp - a.xp ||
          a.created_at.localeCompare(b.created_at)
        );
      }
      return (
        b.xp - a.xp ||
        b.streak - a.streak ||
        a.created_at.localeCompare(b.created_at)
      );
    });

    const ranked: LeaderboardCategoryEntryRow[] = enriched.map((row, idx) => ({
      user_id: row.user_id,
      display_name: row.display_name,
      avatar_url: row.avatar_url,
      xp: row.xp,
      streak: row.streak,
      reputation: row.reputation,
      posts_count: row.posts_count,
      answers_count: row.answers_count,
      rank: idx + 1,
    }));

    const entries = ranked.slice(0, limit);
    const myRank = user
      ? (ranked.find((row) => row.user_id === user.id) ?? null)
      : null;

    return NextResponse.json(
      { entries, myRank },
      {
        headers: {
          "Cache-Control": user
            ? "private, no-store"
            : "public, s-maxage=15, stale-while-revalidate=30",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "خطای داخلی در دریافت رتبه‌بندی." },
      { status: 500 }
    );
  }
}

