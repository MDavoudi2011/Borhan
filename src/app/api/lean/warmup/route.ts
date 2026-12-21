import { after, connection, NextResponse } from "next/server";
import {
  getLeanRunnerConfig,
  pingLeanRunnerHealth,
  shouldTriggerWarmup,
} from "@/lib/lean/warmup";

const WARMUP_THROTTLE_MS = 3 * 60 * 1000;
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

export async function GET() {
  await connection();

  const { url } = getLeanRunnerConfig();
  if (url && shouldTriggerWarmup(WARMUP_THROTTLE_MS)) {
    after(async () => {
      await pingLeanRunnerHealth(15_000);
    });
  }

  return NextResponse.json(
    { status: "ok" },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
