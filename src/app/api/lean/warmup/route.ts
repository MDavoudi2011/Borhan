import { NextResponse } from "next/server";
import { serverDeps } from "@/lib/server-deps";

const WARMUP_THROTTLE_MS = 3 * 60 * 1000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

export async function GET() {
  await serverDeps.markDynamic();

  const { url } = serverDeps.getLeanRunnerConfig();
  if (url) {
    serverDeps.scheduleAfter(async () => {
      await serverDeps.warmupRunnerIfDue(WARMUP_THROTTLE_MS, 15_000);
    });
  }

  return NextResponse.json(
    { status: "ok" },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
