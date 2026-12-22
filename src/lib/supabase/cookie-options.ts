import type { CookieOptions } from "@supabase/ssr";

/**
 * Session cookie defaults shared by browser, server and proxy Supabase clients.
 * Browsers ignore Secure over plain HTTP, and local E2E runs on http://localhost.
 */
export function sessionCookieOptions(): CookieOptions {
  const secure =
    typeof window !== "undefined"
      ? window.location.protocol === "https:"
      : (() => {
          const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
          return siteUrl
            ? siteUrl.toLowerCase().startsWith("https://")
            : process.env.NODE_ENV === "production";
        })();

  return { path: "/", sameSite: "lax", secure };
}
