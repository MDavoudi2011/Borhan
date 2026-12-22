export const ONBOARDING_PATH = "/onboarding";
// Routes under src/app/(app) that require auth + completed onboarding.
// /projects, /community and /u are intentionally public and guest-readable.
export const GUARDED_APP_ROUTES = [
  "/learn",
  "/practice",
  "/leaderboard",
  "/profile",
] as const;

export type RouteAccessDecision =
  | { type: "next" }
  | { type: "redirect"; to: string; next?: string }
  | { type: "misconfigured" };

export function matchesRoutePrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isOnboardingPath(pathname: string): boolean {
  return matchesRoutePrefix(pathname, ONBOARDING_PATH);
}

export function isGuardedAppPath(pathname: string): boolean {
  return GUARDED_APP_ROUTES.some((prefix) => matchesRoutePrefix(pathname, prefix));
}

export function isApiPath(pathname: string): boolean {
  return matchesRoutePrefix(pathname, "/api");
}

export function isProtectedPath(pathname: string): boolean {
  return isOnboardingPath(pathname) || isGuardedAppPath(pathname);
}

export function buildSafeNextPath(pathname: string, search: string): string | null {
  if (!pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("\\")) {
    return null;
  }
  const candidate = `${pathname}${search}`;
  if (candidate.includes("\n") || candidate.includes("\r")) return null;
  return candidate;
}

export const SAFE_AUTH_FALLBACK_PATH = "/learn";

export function sanitizeNextPath(
  nextParam: string | null | undefined
): string {
  if (
    !nextParam ||
    !nextParam.startsWith("/") ||
    nextParam.startsWith("//") ||
    nextParam.includes("\\") ||
    /[\r\n]/.test(nextParam)
  ) {
    return SAFE_AUTH_FALLBACK_PATH;
  }
  return nextParam;
}

export function resolveSafeAuthRedirectUrl(
  nextParam: string | null,
  origin: string
): string {
  const fallback = `${origin}${SAFE_AUTH_FALLBACK_PATH}`;
  const candidate = sanitizeNextPath(nextParam);

  try {
    const resolved = new URL(candidate, origin);
    return resolved.origin === origin ? resolved.toString() : fallback;
  } catch {
    return fallback;
  }
}

export interface RouteAccessInput {
  readonly pathname: string;
  readonly hasEnv: boolean;
  readonly hasUser: boolean;
  readonly onboardingCompleted?: boolean | null;
}

export function resolveRouteAccess(input: RouteAccessInput): RouteAccessDecision {
  const { pathname, hasEnv, hasUser, onboardingCompleted } = input;
  const onboardingRoute = isOnboardingPath(pathname);
  const guardedRoute = isGuardedAppPath(pathname);

  if (!hasEnv) {
    return onboardingRoute || guardedRoute
      ? { type: "misconfigured" }
      : { type: "next" };
  }

  if (!onboardingRoute && !guardedRoute) {
    return { type: "next" };
  }

  if (!hasUser) {
    return { type: "redirect", to: "/login", next: pathname };
  }

  if (onboardingRoute) {
    return onboardingCompleted === true
      ? { type: "redirect", to: "/learn" }
      : { type: "next" };
  }

  return onboardingCompleted === true
    ? { type: "next" }
    : { type: "redirect", to: ONBOARDING_PATH };
}
