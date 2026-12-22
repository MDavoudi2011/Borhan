import { after, connection, NextResponse } from "next/server";
import { getLeanRunnerConfig, warmupRunnerIfDue } from "@/lib/lean/warmup";

const WARMUP_THROTTLE_MS = 3 * 60 * 1000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

export async function GET() {
  await connection();

  const { url } = getLeanRunnerConfig();
  if (url) {
    after(async () => {
      await warmupRunnerIfDue(WARMUP_THROTTLE_MS, 15_000);
    });
  }

  return NextResponse.json(
    { status: "ok" },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
