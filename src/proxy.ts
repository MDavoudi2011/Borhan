import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildSafeNextPath,
  isApiPath,
  isProtectedPath,
  resolveRouteAccess,
} from "@/lib/auth/route-guard";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";
import type { Database } from "@/lib/supabase/types";

function redirectWithCookies(
  request: NextRequest,
  destinationPath: string,
  baseResponse: NextResponse,
  nextPath?: string
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = destinationPath;
  url.search = "";
  if (nextPath) {
    url.searchParams.set("next", nextPath);
  }
  const redirectRes = NextResponse.redirect(url);
  for (const cookie of baseResponse.cookies.getAll()) {
    redirectRes.cookies.set(cookie);
  }
  return redirectRes;
}

function misconfiguredResponse(): NextResponse {
  return new NextResponse("Server configuration error", {
    status: 500,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname, search } = request.nextUrl;

  // API route handlers authenticate themselves (Bearer CRON_SECRET, Supabase
  // session, etc.); skip the proxy's Supabase auth round-trip for them.
  if (isApiPath(pathname)) {
    return response;
  }

  const env = getSupabaseEnv();
  if (!env) {
    const decision = resolveRouteAccess({
      pathname,
      hasEnv: false,
      hasUser: false,
    });
    return decision.type === "misconfigured"
      ? misconfiguredResponse()
      : response;
  }

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
    cookieOptions: sessionCookieOptions(),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Always verify and refresh the auth session on the server via getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isProtectedPath(pathname)) {
    return response;
  }

  let onboardingCompleted: boolean | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();
    onboardingCompleted = profile?.onboarding_completed === true;
  }

  const decision = resolveRouteAccess({
    pathname,
    hasEnv: true,
    hasUser: Boolean(user),
    onboardingCompleted,
  });

  if (decision.type === "redirect") {
    return redirectWithCookies(
      request,
      decision.to,
      response,
      decision.next ? buildSafeNextPath(decision.next, search) ?? undefined : undefined
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
