"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  KeyRound,
  LogOut,
  MessagesSquare,
  Pencil,
  Sun,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import { PasswordModal } from "@/components/profile/password-modal";
import { ProfileGuestView } from "@/components/profile/profile-guest-view";
import { ProfileIdentityCard } from "@/components/profile/profile-identity-card";
import { ProfileProjectsCard } from "@/components/profile/profile-projects-card";
import { ProfileStatsGrid } from "@/components/profile/profile-stats-grid";
import { ThemeSegmentedControl } from "@/components/profile/theme-segmented-control";
import { ProfilePageSkeleton } from "@/components/ui/page-skeletons";
import { PROFILE_COPY } from "@/data/profile";
import { useProgress } from "@/engine/use-progress";
import { clearAppCachePrefix } from "@/lib/app-cache";
import { hasEmailPasswordIdentity } from "@/lib/supabase/profile-actions";

export interface ProfileHubProps {
  playableSlugs: readonly string[];
  totalPlayableCount: number;
}

export function ProfileHub({
  playableSlugs,
  totalPlayableCount,
}: ProfileHubProps) {
  const router = useRouter();
  const {
    user,
    displayName,
    avatarUrl,
    reputation,
    loading,
    signOut,
    setDisplayNameLocal,
    setAvatarUrlLocal,
    refreshUser,
  } = useAuth();
  const { progress, effectiveStreak, masteredCount, isHydrated } =
    useProgress(playableSlugs);
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const hasPassword = user ? hasEmailPasswordIdentity(user) : false;

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    clearAppCachePrefix("practice:");
    clearAppCachePrefix("leaderboard:");
    clearAppCachePrefix("community:");
    clearAppCachePrefix("projects:");
    await signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      {loading || !isHydrated ? (
        <ProfilePageSkeleton />
      ) : !user ? (
        <ProfileGuestView
          xp={progress.xp}
          streak={effectiveStreak}
          completedCount={masteredCount}
          totalPlayableCount={totalPlayableCount}
        />
      ) : (
        <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[84px]">
            <ProfileIdentityCard
              userId={user.id}
              displayName={displayName}
              avatarUrl={avatarUrl}
              email={user.email}
              createdAt={user.created_at}
              onAvatarUpdated={(nextUrl) => setAvatarUrlLocal(nextUrl, false)}
            />

            <ProfileStatsGrid
              layout="2x2"
              xp={progress.xp}
              streak={effectiveStreak}
              completedCount={masteredCount}
              totalPlayableCount={totalPlayableCount}
              reputation={reputation}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <section
              aria-label="تنظیمات"
              className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
            >
            <Link
              href="/community"
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-sm font-medium text-foreground transition-colors duration-150 outline-none hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
            >
              <span className="inline-flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-accent-border/50 bg-accent text-primary">
                  <MessagesSquare aria-hidden="true" strokeWidth={1.85} className="size-4" />
                </span>
                <span>{PROFILE_COPY.settings.communityRow}</span>
              </span>
              <ChevronLeft
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 shrink-0 text-muted-foreground"
              />
            </Link>

            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-sm font-medium text-foreground transition-colors duration-150 outline-none hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
            >
              <span className="inline-flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-accent-border/50 bg-accent text-primary">
                  <Pencil aria-hidden="true" strokeWidth={1.85} className="size-4" />
                </span>
                <span>{PROFILE_COPY.settings.editProfileRow}</span>
              </span>
              <ChevronLeft
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 shrink-0 text-muted-foreground"
              />
            </button>

            <button
              type="button"
              onClick={() => setPasswordOpen(true)}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-sm font-medium text-foreground transition-colors duration-150 outline-none hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
            >
              <span className="inline-flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-hint-border/50 bg-hint-surface text-hint">
                  <KeyRound aria-hidden="true" strokeWidth={1.85} className="size-4" />
                </span>
                <span>
                  {hasPassword
                    ? PROFILE_COPY.settings.changePasswordRow
                    : PROFILE_COPY.settings.setPasswordRow}
                </span>
              </span>
              <ChevronLeft
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 shrink-0 text-muted-foreground"
              />
            </button>

            <div className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
              <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-success-border/50 bg-success-surface text-success">
                  <Sun aria-hidden="true" strokeWidth={1.85} className="size-4" />
                </span>
                <span>{PROFILE_COPY.settings.appearanceRow}</span>
              </span>
              <ThemeSegmentedControl />
            </div>

            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start text-sm font-medium text-destructive transition-colors duration-150 outline-none hover:bg-destructive-surface/45 focus-visible:bg-destructive-surface/55 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-50 sm:px-5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-destructive-border/50 bg-destructive-surface text-destructive">
                <LogOut aria-hidden="true" strokeWidth={1.85} className="size-4" />
              </span>
              <span>
                {signingOut
                  ? PROFILE_COPY.settings.signOutLoading
                  : PROFILE_COPY.settings.signOutRow}
              </span>
            </button>
          </section>

          <ProfileProjectsCard userId={user.id} />

          {editOpen ? (
            <EditProfileModal
              userId={user.id}
              initialName={displayName ?? ""}
              initialAvatarUrl={avatarUrl}
              onClose={() => setEditOpen(false)}
              onSaved={({
                displayName: nextName,
                avatarUrl: nextAvatar,
                removed,
              }) => {
                setDisplayNameLocal(nextName);
                setAvatarUrlLocal(nextAvatar, removed);
              }}
            />
          ) : null}

          {passwordOpen ? (
            <PasswordModal
              hasPassword={hasPassword}
              onClose={() => setPasswordOpen(false)}
              onUpdated={refreshUser}
            />
          ) : null}
          </div>
        </div>
      )}
    </main>
  );
}
