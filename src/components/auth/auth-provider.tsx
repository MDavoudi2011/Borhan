"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";

const AVATAR_REMOVED_PREFIX = "borhan_avatar_removed_";

export interface AuthContextValue {
  readonly user: User | null;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
  readonly loading: boolean;
  readonly signOut: () => Promise<void>;
  readonly setDisplayNameLocal: (name: string | null) => void;
  readonly setAvatarUrlLocal: (url: string | null, markRemoved?: boolean) => void;
  readonly refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  displayName: null,
  avatarUrl: null,
  loading: false,
  signOut: async () => {},
  setDisplayNameLocal: () => {},
  setAvatarUrlLocal: () => {},
  refreshUser: async () => {},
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

function deriveMetadataAvatar(user: User): string | null {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const candidate =
    (typeof meta?.avatar_url === "string" && meta.avatar_url.trim()) ||
    (typeof meta?.picture === "string" && meta.picture.trim()) ||
    "";
  return candidate || null;
}

function isAvatarRemovalMarked(userId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(`${AVATAR_REMOVED_PREFIX}${userId}`) === "1";
  } catch {
    return false;
  }
}

function setAvatarRemovalMark(userId: string, removed: boolean): void {
  if (typeof window === "undefined") return;
  try {
    const key = `${AVATAR_REMOVED_PREFIX}${userId}`;
    if (removed) window.sessionStorage.setItem(key, "1");
    else window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors safely.
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isConfigured = getSupabaseEnv() !== null;
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const requestSeqRef = useRef(0);

  const hydrateVerifiedUser = useCallback(async () => {
    if (!isConfigured) return;
    const seq = ++requestSeqRef.current;
    const supabase = createClient();
    const {
      data: { user: verifiedUser },
    } = await supabase.auth.getUser();

    if (seq !== requestSeqRef.current) return;

    setUser(verifiedUser ?? null);
    if (!verifiedUser) {
      setDisplayName(null);
      setAvatarUrl(null);
      setLoading(false);
      return;
    }

    const fallbackName = deriveFallbackDisplayName(verifiedUser);
    const metaAvatar = deriveMetadataAvatar(verifiedUser);
    setDisplayName(fallbackName);
    setLoading(false);

    const { data } = await supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", verifiedUser.id)
      .maybeSingle();

    if (seq !== requestSeqRef.current) return;

    if (data?.display_name) {
      setDisplayName(data.display_name);
    }

    if (data?.avatar_url) {
      setAvatarUrl(data.avatar_url);
      return;
    }

    // Auto-sync Google avatar once for existing users whose profile avatar_url is null.
    if (metaAvatar && !isAvatarRemovalMarked(verifiedUser.id)) {
      setAvatarUrl(metaAvatar);
      await supabase
        .from("profiles")
        .upsert(
          { id: verifiedUser.id, avatar_url: metaAvatar },
          { onConflict: "id" }
        );
    } else {
      setAvatarUrl(null);
    }
  }, [isConfigured]);

  useEffect(() => {
    if (!isConfigured) return;

    const supabase = createClient();
    let active = true;

    async function runHydrate(): Promise<void> {
      if (!active) return;
      await hydrateVerifiedUser();
    }

    void runHydrate();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        if (active) {
          setUser(null);
          setDisplayName(null);
          setAvatarUrl(null);
          setLoading(false);
        }
        return;
      }
      void runHydrate();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, hydrateVerifiedUser]);

  const signOut = useCallback(async () => {
    if (!isConfigured) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setDisplayName(null);
    setAvatarUrl(null);
  }, [isConfigured]);

  const setDisplayNameLocal = useCallback((name: string | null) => {
    setDisplayName(name);
  }, []);

  const setAvatarUrlLocal = useCallback(
    (url: string | null, markRemoved = false) => {
      setAvatarUrl(url);
      if (user) {
        setAvatarRemovalMark(user.id, markRemoved && url === null);
      }
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      displayName,
      avatarUrl,
      loading,
      signOut,
      setDisplayNameLocal,
      setAvatarUrlLocal,
      refreshUser: hydrateVerifiedUser,
    }),
    [
      user,
      displayName,
      avatarUrl,
      loading,
      signOut,
      setDisplayNameLocal,
      setAvatarUrlLocal,
      hydrateVerifiedUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
