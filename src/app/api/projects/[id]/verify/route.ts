import { after, NextResponse } from "next/server";
import { readJsonWithLimit } from "@/lib/http/read-json";
import { checkRateLimit, getClientIpKey } from "@/lib/lean/rate-limit";
import { verifyHybrid } from "@/lib/lean/verify-hybrid";
import { pingLeanRunnerHealth, shouldTriggerWarmup } from "@/lib/lean/warmup";
import {
  bundleProjectFiles,
  mapDiagnosticLineToFile,
} from "@/lib/projects/lean-bundler";
import { verifyProjectRequestSchema } from "@/lib/projects/schemas";
import { resolveProjectByIdOrSlug } from "@/lib/projects/server-helpers";
import { resolveFilesForVerification } from "@/lib/projects/verify-files";
import type {
  MappedProjectDiagnostic,
  ProjectVerificationResponse,
} from "@/lib/projects/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const maxDuration = 20;

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const rateKey = getClientIpKey(request, "project-verify");
    const limit = checkRateLimit(rateKey, {
      maxRequests: 25,
      windowMs: 60_000,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "تعداد درخواست‌های بررسی کد بیش از حد مجاز است. لطفاً چند لحظه صبر کنید.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(limit.retryAfterSec),
          },
        }
      );
    }

    const { id } = await context.params;
    const viewer = await getAuthenticatedUser().catch(() => null);
    const access = await resolveProjectByIdOrSlug(id, viewer);

    if (!access) {
      return NextResponse.json(
        { error: "پروژه مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const bodyResult = await readJsonWithLimit(request);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.message },
        { status: bodyResult.status, headers: NO_STORE_HEADERS }
      );
    }
    const parsed = verifyProjectRequestSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "درخواست بررسی نامعتبر است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient();
    const filesToVerify = await resolveFilesForVerification({
      persist: access.canEdit && parsed.data.persist,
      clientFiles: parsed.data.files,
      loadStoredFiles: async () => {
        const { data: dbFiles, error: dbFilesError } = await admin
          .from("project_files")
          .select("id, name, content, order_index")
          .eq("project_id", access.row.id)
          .order("order_index", { ascending: true });
        if (dbFilesError) {
          throw new Error(`Failed to load project files: ${dbFilesError.message}`);
        }
        return dbFiles ?? [];
      },
    });

    if (filesToVerify.length === 0) {
      return NextResponse.json(
        { error: "این پروژه هیچ فایل .lean برای بررسی ندارد." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { bundledCode, fileLineRanges } = bundleProjectFiles(filesToVerify);
    const result = await verifyHybrid(bundledCode, {
      mode: "community",
      timeoutMs: 12_000,
      onFallback: () => {
        if (shouldTriggerWarmup(30_000)) {
          after(async () => {
            await pingLeanRunnerHealth(15_000);
          });
        }
      },
    });

    const diagnostics: MappedProjectDiagnostic[] = (result.errors ?? []).map(
      (diag) => {
        const mapped = mapDiagnosticLineToFile(diag.line, fileLineRanges);
        return {
          fileId: mapped.fileId,
          fileName: mapped.fileName,
          localLine: mapped.localLine,
          bundledLine: diag.line,
          col: diag.col,
          message: diag.message,
        };
      }
    );

    let primaryError: MappedProjectDiagnostic | undefined;
    if (result.error) {
      const mapped = mapDiagnosticLineToFile(result.error.line, fileLineRanges);
      primaryError = {
        fileId: mapped.fileId,
        fileName: mapped.fileName,
        localLine: mapped.localLine,
        bundledLine: result.error.line,
        col: 1,
        message: result.error.messageFa,
      };
    }

    const isVerifiedNow = Boolean(result.ok && result.accomplished);
    let persisted = false;

    if (access.canEdit && parsed.data.persist && !result.warmingUp) {
      const { error: persistErr } = await admin
        .from("projects")
        .update({
          is_verified: isVerifiedNow,
          last_verified_engine: result.engine,
        })
        .eq("id", access.row.id);
      persisted = !persistErr;
    }

    const payload: ProjectVerificationResponse = {
      ok: result.ok,
      accomplished: result.accomplished,
      engine: result.engine,
      warmingUp: result.warmingUp,
      goals: result.goals,
      error: primaryError,
      diagnostics,
      persisted,
      isVerified: persisted ? isVerifiedNow : access.row.is_verified,
    };

    return NextResponse.json(payload, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("[api/projects/[id]/verify] POST error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در بررسی پروژه رخ داد." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
