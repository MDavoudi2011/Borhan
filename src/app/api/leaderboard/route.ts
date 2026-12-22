import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import {
  toPublicLeaderboardEntry,
  type LeaderboardRpcEntryRow,
} from "@/lib/leaderboard/projection";
import type { LeaderboardCategory } from "@/lib/supabase/types";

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
    const user = await getAuthenticatedUser().catch(() => null);

    const { data: entriesData, error: entriesError } = await admin.rpc(
      "get_leaderboard_entries",
      { p_category: category, p_limit: limit }
    );

    if (entriesError) {
      console.error("[api/leaderboard] RPC error:", entriesError.message);
      return NextResponse.json(
        { error: "دریافت اطلاعات رتبه‌بندی ناموفق بود." },
        { status: 500 }
      );
    }

    const entries = ((entriesData ?? []) as LeaderboardRpcEntryRow[]).map(
      toPublicLeaderboardEntry
    );

    let myRank = null;
    if (user) {
      const { data: myData, error: myError } = await admin.rpc(
        "get_my_leaderboard_entry",
        { p_category: category, p_user_id: user.id }
      );

      if (myError) {
        console.error("[api/leaderboard] my rank RPC error:", myError.message);
        return NextResponse.json(
          { error: "دریافت اطلاعات رتبه‌بندی ناموفق بود." },
          { status: 500 }
        );
      }

      const myRow = (myData?.[0] as LeaderboardRpcEntryRow | undefined) ?? null;
      myRank = myRow ? toPublicLeaderboardEntry(myRow) : null;
    }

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
  } catch (err) {
    console.error("[api/leaderboard] GET error:", err);
    return NextResponse.json(
      { error: "خطای داخلی در دریافت رتبه‌بندی." },
      { status: 500 }
    );
  }
}
