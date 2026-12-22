import { after, connection } from "next/server";
import { generateDailyChallengeWithRetry } from "@/lib/ai/generate-daily-challenge";
import { isAuthorizedCronRequest } from "@/lib/cron/auth";
import { resolveAuthoritativeStarter } from "@/lib/lean/authoritative-starter";
import { verifyHybrid } from "@/lib/lean/verify-hybrid";
import { getLeanRunnerConfig, warmupRunnerIfDue } from "@/lib/lean/warmup";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";

/**
 * Server-side dependency container for route handlers.
 * Tests (and future adapters) may swap entries without module mocking.
 */
export const serverDeps = {
  createAdminClient,
  createClient,
  getAuthenticatedUser,
  verifyHybrid,
  resolveAuthoritativeStarter,
  warmupRunnerIfDue,
  getLeanRunnerConfig,
  generateDailyChallengeWithRetry,
  isAuthorizedCronRequest,
  scheduleAfter: (task: () => Promise<void> | void) => {
    after(task);
  },
  markDynamic: () => connection(),
};

export type ServerDeps = typeof serverDeps;
