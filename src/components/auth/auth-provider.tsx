"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

export interface AuthContextValue {
  readonly user: User | null;
  readonly displayName: string | null;
  readonly loading: boolean;
  readonly signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  displayName: null,
  loading: false,
  signOut: async () => {},
});

function deriveFallbackDisplayName(user: User): string | null {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const candidate =
    (typeof meta?.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta?.display_name === "string" && meta.display_name.trim()) ||
    (typeof meta?.name === "string" && meta.name.trim()) ||
    (user.email ? user.email.split("@")[0] : "");
  return candidate || null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isConfigured = getSupabaseEnv() !== null;
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);

  useEffect(() => {
    if (!isConfigured) return;

    const supabase = createClient();
    let active = true;

    async function hydrateUser(nextUser: User | null): Promise<void> {
      if (!active) return;
      setUser(nextUser);

      if (!nextUser) {
        setDisplayName(null);
        setLoading(false);
        return;
      }

      const fallback = deriveFallbackDisplayName(nextUser);
      setDisplayName(fallback);
      setLoading(false);

      const { data } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", nextUser.id)
        .maybeSingle();

      if (active && data?.display_name) {
        setDisplayName(data.display_name);
      }
    }

    void supabase.auth.getUser().then(({ data }) => {
      void hydrateUser(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        void hydrateUser(null);
        return;
      }
      // Verify the user via getUser() rather than trusting session payload blindly.
      void supabase.auth.getUser().then(({ data }) => {
        void hydrateUser(data.user ?? null);
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isConfigured]);

  const signOut = useCallback(async () => {
    if (!isConfigured) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setDisplayName(null);
  }, [isConfigured]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, displayName, loading, signOut }),
    [user, displayName, loading, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

