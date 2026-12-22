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
import { clearAppCachePrefix } from "@/lib/app-cache";
import {
  resolveProfileSnapshot,
  retryOnError,
} from "@/lib/auth/profile-hydration";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { ProfileRole } from "@/lib/supabase/types";

const AVATAR_REMOVED_PREFIX = "borhan_avatar_removed_";
const PROFILE_CACHE_KEY = "borhan_profile_cache_v2";

interface CachedProfileSnapshot {
  readonly userId: string;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
  readonly onboardingCompleted: boolean | null;
  readonly skillLevel: number;
  readonly placementLessonSlug: string | null;
  readonly reputation: number;
  readonly role: ProfileRole;
}

export interface OnboardingLocalUpdate {
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly skillLevel: number;
  readonly placementLessonSlug: string | null;
}

export interface AuthContextValue {
  readonly user: User | null;
  readonly displayName: string | null;
  readonly avatarUrl: string | null;
  readonly onboardingCompleted: boolean | null;
  readonly skillLevel: number;
  readonly placementLessonSlug: string | null;
  readonly reputation: number;
  readonly role: ProfileRole;
  readonly verified: boolean;
  readonly profileLoaded: boolean;
  readonly loading: boolean;
  readonly signOut: () => Promise<void>;
  readonly setDisplayNameLocal: (name: string | null) => void;
  readonly setAvatarUrlLocal: (url: string | null, markRemoved?: boolean) => void;
  readonly setPlacementLessonSlugLocal: (slug: string | null) => void;
  readonly markOnboardingCompletedLocal: (data: OnboardingLocalUpdate) => void;
  readonly refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  displayName: null,
  avatarUrl: null,
  onboardingCompleted: null,
  skillLevel: 1,
  placementLessonSlug: null,
  reputation: 0,
  role: "user",
  verified: true,
  profileLoaded: false,
  loading: false,
  signOut: async () => {},
  setDisplayNameLocal: () => {},
  setAvatarUrlLocal: () => {},
  setPlacementLessonSlugLocal: () => {},
  markOnboardingCompletedLocal: () => {},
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

function readProfileCache(userId: string): CachedProfileSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedProfileSnapshot>;
    if (parsed.userId !== userId) return null;
    return {
      userId,
      displayName: typeof parsed.displayName === "string" ? parsed.displayName : null,
      avatarUrl: typeof parsed.avatarUrl === "string" ? parsed.avatarUrl : null,
      onboardingCompleted:
        typeof parsed.onboardingCompleted === "boolean"
          ? parsed.onboardingCompleted
          : null,
      skillLevel: typeof parsed.skillLevel === "number" ? parsed.skillLevel : 1,
      placementLessonSlug:
        typeof parsed.placementLessonSlug === "string"
          ? parsed.placementLessonSlug
          : null,
      reputation: typeof parsed.reputation === "number" ? parsed.reputation : 0,
      role: parsed.role === "admin" ? "admin" : "user",
    };
  } catch {
    return null;
  }
}

function writeProfileCache(snapshot: CachedProfileSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage errors safely.
  }
}

function clearProfileCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PROFILE_CACHE_KEY);
  } catch {
    // Ignore storage errors safely.
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isConfigured = getSupabaseEnv() !== null;
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean | null>(null);
  const [skillLevel, setSkillLevel] = useState<number>(1);
  const [placementLessonSlug, setPlacementLessonSlug] = useState<string | null>(null);
  const [reputation, setReputation] = useState<number>(0);
  const [role, setRole] = useState<ProfileRole>("user");
  const [verified, setVerified] = useState<boolean>(!isConfigured);
  const [profileLoaded, setProfileLoaded] = useState<boolean>(!isConfigured);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const requestSeqRef = useRef(0);
  const verifiedUserIdRef = useRef<string | null>(null);

  const resetSignedOutState = useCallback(() => {
    clearProfileCache();
    clearAppCachePrefix("projects:");
    verifiedUserIdRef.current = null;
    setUser(null);
    setDisplayName(null);
    setAvatarUrl(null);
    setOnboardingCompleted(null);
    setSkillLevel(1);
    setPlacementLessonSlug(null);
    setReputation(0);
    setRole("user");
    setVerified(true);
    setProfileLoaded(true);
    setLoading(false);
  }, []);

  const hydrateVerifiedUser = useCallback(async () => {
    if (!isConfigured) return;
    const seq = ++requestSeqRef.current;
    const supabase = createClient();

    try {
      // Fast cookie read (~2ms) so UI chrome recognizes signed-in vs guest immediately.
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (seq !== requestSeqRef.current) return;

      if (!session?.user) {
        resetSignedOutState();
        return;
      }

      const sessionUser = session.user;
      if (verifiedUserIdRef.current !== sessionUser.id) {
        clearAppCachePrefix("projects:");
        setVerified(false);
        setProfileLoaded(false);
        setOnboardingCompleted(null);
        setSkillLevel(1);
        setPlacementLessonSlug(null);
        setReputation(0);
        setRole("user");
        setAvatarUrl(null);
      }

      setUser(sessionUser);
      setLoading(false);

      const cached = readProfileCache(sessionUser.id);
      const fallbackName = deriveFallbackDisplayName(sessionUser);

      if (cached) {
        setDisplayName(cached.displayName ?? fallbackName);
        setAvatarUrl(cached.avatarUrl);
        setOnboardingCompleted(cached.onboardingCompleted);
        setSkillLevel(cached.skillLevel);
        setPlacementLessonSlug(cached.placementLessonSlug);
        setReputation(cached.reputation);
        setRole(cached.role);
      } else {
        setDisplayName(fallbackName);
      }

      // Verify JWT with Auth server AND load profile row in parallel (single round-trip).
      const [userRes, profileRes] = await Promise.all([
        retryOnError(
          () => supabase.auth.getUser(),
          (res) => Boolean(res.error)
        ),
        retryOnError(
          () =>
            supabase
              .from("profiles")
              .select(
                "display_name, avatar_url, onboarding_completed, skill_level, placement_lesson_slug, reputation, role"
              )
              .eq("id", sessionUser.id)
              .maybeSingle(),
          (res) => Boolean(res.error)
        ),
      ]);

      if (seq !== requestSeqRef.current) return;

      const verifiedUser = userRes.data.user;
      if (!verifiedUser) {
        if (userRes.error) {
          console.error("[auth] user verification failed:", userRes.error);
          setLoading(false);
          return;
        }
        resetSignedOutState();
        return;
      }

      verifiedUserIdRef.current = verifiedUser.id;
      setUser(verifiedUser);

      if (profileRes.error) {
        console.error("[auth] profile hydration failed:", profileRes.error);
        setVerified(true);
        if (cached) {
          setProfileLoaded(true);
        }
        setLoading(false);
        return;
      }

      const metaAvatar = deriveMetadataAvatar(verifiedUser);
      const resolved = resolveProfileSnapshot({
        data: profileRes.data,
        fallbackName: deriveFallbackDisplayName(verifiedUser),
        metaAvatar,
        avatarRemovalMarked: isAvatarRemovalMarked(verifiedUser.id),
      });

      if (resolved.shouldUpsertMetadataAvatar && metaAvatar) {
        void supabase
          .from("profiles")
          .upsert(
            { id: verifiedUser.id, avatar_url: metaAvatar },
            { onConflict: "id" }
          );
      }

      setDisplayName(resolved.displayName);
      setAvatarUrl(resolved.avatarUrl);
      setOnboardingCompleted(resolved.onboardingCompleted);
      setSkillLevel(resolved.skillLevel);
      setPlacementLessonSlug(resolved.placementLessonSlug);
      setReputation(resolved.reputation);
      setRole(resolved.role);
      setVerified(true);
      setProfileLoaded(true);
      setLoading(false);

      writeProfileCache({
        userId: verifiedUser.id,
        displayName: resolved.displayName,
        avatarUrl: resolved.avatarUrl,
        onboardingCompleted: resolved.onboardingCompleted,
        skillLevel: resolved.skillLevel,
        placementLessonSlug: resolved.placementLessonSlug,
        reputation: resolved.reputation,
        role: resolved.role,
      });
    } catch (error) {
      if (seq === requestSeqRef.current) {
        console.error("[auth] hydration failed:", error);
        setLoading(false);
      }
    }
  }, [isConfigured, resetSignedOutState]);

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
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      if (!session || event === "SIGNED_OUT") {
        if (active) {
          requestSeqRef.current++;
          resetSignedOutState();
        }
        return;
      }
      if (active) {
        void runHydrate();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isConfigured, hydrateVerifiedUser, resetSignedOutState]);

  const signOut = useCallback(async () => {
    if (!isConfigured) return;
    requestSeqRef.current++;
    const supabase = createClient();
    await supabase.auth.signOut();
    resetSignedOutState();
  }, [isConfigured, resetSignedOutState]);

  const setDisplayNameLocal = useCallback(
    (name: string | null) => {
      setDisplayName(name);
      if (user) {
        const cached = readProfileCache(user.id);
        writeProfileCache({
          userId: user.id,
          displayName: name,
          avatarUrl: cached?.avatarUrl ?? avatarUrl,
          onboardingCompleted: cached?.onboardingCompleted ?? onboardingCompleted,
          skillLevel: cached?.skillLevel ?? skillLevel,
          placementLessonSlug:
            cached?.placementLessonSlug ?? placementLessonSlug,
          reputation: cached?.reputation ?? reputation,
          role: cached?.role ?? role,
        });
      }
    },
    [user, avatarUrl, onboardingCompleted, skillLevel, placementLessonSlug, reputation, role]
  );

  const setAvatarUrlLocal = useCallback(
    (url: string | null, markRemoved = false) => {
      setAvatarUrl(url);
      if (user) {
        setAvatarRemovalMark(user.id, markRemoved && url === null);
        const cached = readProfileCache(user.id);
        writeProfileCache({
          userId: user.id,
          displayName: cached?.displayName ?? displayName,
          avatarUrl: url,
          onboardingCompleted: cached?.onboardingCompleted ?? onboardingCompleted,
          skillLevel: cached?.skillLevel ?? skillLevel,
          placementLessonSlug:
            cached?.placementLessonSlug ?? placementLessonSlug,
          reputation: cached?.reputation ?? reputation,
          role: cached?.role ?? role,
        });
      }
    },
    [user, displayName, onboardingCompleted, skillLevel, placementLessonSlug, reputation, role]
  );

  const setPlacementLessonSlugLocal = useCallback(
    (slug: string | null) => {
      setPlacementLessonSlug(slug);
      if (user) {
        const cached = readProfileCache(user.id);
        writeProfileCache({
          userId: user.id,
          displayName: cached?.displayName ?? displayName,
          avatarUrl: cached?.avatarUrl ?? avatarUrl,
          onboardingCompleted: cached?.onboardingCompleted ?? onboardingCompleted,
          skillLevel: cached?.skillLevel ?? skillLevel,
          placementLessonSlug: slug,
          reputation: cached?.reputation ?? reputation,
          role: cached?.role ?? role,
        });
      }
    },
    [user, displayName, avatarUrl, onboardingCompleted, skillLevel, reputation, role]
  );

  const markOnboardingCompletedLocal = useCallback(
    (data: OnboardingLocalUpdate) => {
      setDisplayName(data.displayName);
      if (data.avatarUrl !== null) {
        setAvatarUrl(data.avatarUrl);
      }
      setSkillLevel(data.skillLevel);
      setPlacementLessonSlug(data.placementLessonSlug);
      setOnboardingCompleted(true);
      setVerified(true);
      setProfileLoaded(true);
      if (user) {
        verifiedUserIdRef.current = user.id;
        writeProfileCache({
          userId: user.id,
          displayName: data.displayName,
          avatarUrl: data.avatarUrl ?? avatarUrl,
          onboardingCompleted: true,
          skillLevel: data.skillLevel,
          placementLessonSlug: data.placementLessonSlug,
          reputation,
          role,
        });
      }
    },
    [user, avatarUrl, reputation, role]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      displayName,
      avatarUrl,
      onboardingCompleted,
      skillLevel,
      placementLessonSlug,
      reputation,
      role,
      verified,
      profileLoaded,
      loading,
      signOut,
      setDisplayNameLocal,
      setAvatarUrlLocal,
      setPlacementLessonSlugLocal,
      markOnboardingCompletedLocal,
      refreshUser: hydrateVerifiedUser,
    }),
    [
      user,
      displayName,
      avatarUrl,
      onboardingCompleted,
      skillLevel,
      placementLessonSlug,
      reputation,
      role,
      verified,
      profileLoaded,
      loading,
      signOut,
      setDisplayNameLocal,
      setAvatarUrlLocal,
      setPlacementLessonSlugLocal,
      markOnboardingCompletedLocal,
      hydrateVerifiedUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
