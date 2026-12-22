import { Buffer } from "node:buffer";
import {
  FIXTURE_USERS,
  MOCK_SITE_URL,
  type FixtureRole,
} from "./data";

/** @supabase/ssr cookie key for http://127.0.0.1:54321 (project ref = first host label). */
export const AUTH_COOKIE_NAME = "sb-127-auth-token";

export function buildAuthUser(role: FixtureRole) {
  const user = FIXTURE_USERS[role];
  return {
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    email_confirmed_at: "2026-11-01T09:00:00.000Z",
    phone: "",
    confirmed_at: "2026-11-01T09:00:00.000Z",
    last_sign_in_at: "2026-12-20T09:00:00.000Z",
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: { full_name: user.displayName },
    identities: [
      {
        id: user.id,
        user_id: user.id,
        identity_data: { email: user.email, sub: user.id },
        provider: "email",
      },
    ],
    created_at: "2026-11-01T09:00:00.000Z",
    updated_at: "2026-12-20T09:00:00.000Z",
    is_anonymous: false,
  };
}

export function buildSession(role: FixtureRole) {
  const user = FIXTURE_USERS[role];
  return {
    access_token: `access-${user.id}`,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    refresh_token: `refresh-${user.id}`,
    user: buildAuthUser(role),
  };
}

/** Cookie value in the exact @supabase/ssr base64url format. */
export function buildAuthCookieValue(role: FixtureRole) {
  const encoded = Buffer.from(JSON.stringify(buildSession(role)), "utf8")
    .toString("base64url");
  return `base64-${encoded}`;
}

export function storageStateFor(role: FixtureRole) {
  return {
    cookies: [
      {
        name: AUTH_COOKIE_NAME,
        value: buildAuthCookieValue(role),
        domain: new URL(MOCK_SITE_URL).hostname,
        path: "/",
        expires: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
        httpOnly: false,
        secure: false,
        sameSite: "Lax" as const,
      },
    ],
    origins: [],
  };
}
