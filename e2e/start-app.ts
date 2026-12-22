/**
 * Starts the mock Supabase server, builds the Next.js app with deterministic
 * mock env (unless E2E_SKIP_BUILD=1), and runs `next start` on :3100.
 * Playwright's webServer launches this file.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { startMockServer } from "./mock/server";
import {
  MOCK_ANON_KEY,
  MOCK_CRON_SECRET,
  MOCK_SERVICE_KEY,
  MOCK_SITE_URL,
  MOCK_SUPABASE_PORT,
  MOCK_SUPABASE_URL,
} from "./fixtures/data";

const APP_PORT = 3100;
const ROOT = path.resolve(import.meta.url ? path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")) : process.cwd());
const NEXT_BIN = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

function buildEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: MOCK_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: MOCK_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: MOCK_SERVICE_KEY,
    CRON_SECRET: MOCK_CRON_SECRET,
    NEXT_PUBLIC_SITE_URL: MOCK_SITE_URL,
    NEXT_TELEMETRY_DISABLED: "1",
  };
  delete env.LEAN_RUNNER_URL;
  delete env.LEAN_RUNNER_SECRET;
  delete env.VERIFY_LIVE_RUNNER;
  delete env.GEMINI_API_KEY;
  delete env.GEMINI_MODEL;
  return env;
}

function runNext(args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [NEXT_BIN, ...args], {
      cwd: process.cwd(),
      env,
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`next ${args.join(" ")} exited with code ${code}`));
    });
  });
}

async function main() {
  void ROOT;
  const env = buildEnv();
  await startMockServer(MOCK_SUPABASE_PORT);

  if (process.env.E2E_SKIP_BUILD !== "1") {
    console.log("[e2e] building production bundle with mock env...");
    await runNext(["build"], env);
  }

  console.log(`[e2e] starting next on http://localhost:${APP_PORT}`);
  const server = spawn(
    process.execPath,
    [NEXT_BIN, "start", "-p", String(APP_PORT)],
    { cwd: process.cwd(), env, stdio: "inherit" }
  );

  const shutdown = () => {
    try {
      server.kill();
    } catch {
      // ignore
    }
    process.exit(0);
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
  server.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("[e2e] startup failed:", err);
  process.exit(1);
});
