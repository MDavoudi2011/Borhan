import { createBrowserClient } from "@supabase/ssr";
import { sessionCookieOptions } from "@/lib/supabase/cookie-options";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/lib/supabase/types";

let browserClient: SupabaseClient<Database> | null = null;
let clientFactoryOverride: (() => SupabaseClient<Database>) | null = null;

/** Test seam: override the browser client factory; pass null to restore. */
export function setClientFactoryForTests(
  factory: (() => SupabaseClient<Database>) | null
): void {
  clientFactoryOverride = factory;
  browserClient = null;
}

export function createClient(): SupabaseClient<Database> {
  if (clientFactoryOverride) return clientFactoryOverride();
  if (browserClient) return browserClient;
  const { url, anonKey } = requireSupabaseEnv();
  browserClient = createBrowserClient<Database>(url, anonKey, {
    cookieOptions: sessionCookieOptions(),
  });
  return browserClient;
}

