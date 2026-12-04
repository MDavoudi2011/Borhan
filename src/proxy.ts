import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/types";

const ONBOARDING_PATH = "/onboarding";
const GUARDED_APP_ROUTES = [
  "/learn",
  "/practice",
  "/leaderboard",
  "/profile",
] as const;

function matchesRoutePrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function redirectWithCookies(
  request: NextRequest,
  destinationPath: string,
  baseResponse: NextResponse
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = destinationPath;
  url.search = "";
  const redirectRes = NextResponse.redirect(url);
  for (const cookie of baseResponse.cookies.getAll()) {
    redirectRes.cookies.set(cookie);
  }
  return redirectRes;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const env = getSupabaseEnv();
  if (!env) {
    return response;
  }

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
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

  const { pathname } = request.nextUrl;
  const isOnboardingRoute = matchesRoutePrefix(pathname, ONBOARDING_PATH);
  const isGuardedAppRoute = GUARDED_APP_ROUTES.some((prefix) =>
    matchesRoutePrefix(pathname, prefix)
  );

  if (isOnboardingRoute) {
    if (!user) {
      return redirectWithCookies(request, "/login", response);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.onboarding_completed === true) {
      return redirectWithCookies(request, "/learn", response);
    }

    return response;
  }

  if (isGuardedAppRoute && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile || profile.onboarding_completed !== true) {
      return redirectWithCookies(request, ONBOARDING_PATH, response);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
