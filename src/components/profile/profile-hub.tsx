"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, KeyRound, LogOut, Pencil, Sun } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import { PasswordModal } from "@/components/profile/password-modal";
import { ProfileGuestView } from "@/components/profile/profile-guest-view";
import { ProfileIdentityCard } from "@/components/profile/profile-identity-card";
import { ProfileStatsGrid } from "@/components/profile/profile-stats-grid";
import { ThemeSegmentedControl } from "@/components/profile/theme-segmented-control";
import { ORDERED_PLAYABLE_SLUGS } from "@/content";
import { PROFILE_COPY } from "@/data/profile";
import { useProgress } from "@/engine/use-progress";
import { hasEmailPasswordIdentity } from "@/lib/supabase/profile-actions";

export function ProfileHub() {
  const router = useRouter();
  const {
    user,
    displayName,
    avatarUrl,
    loading,
    signOut,
    setDisplayNameLocal,
    setAvatarUrlLocal,
    refreshUser,
  } = useAuth();
  const { progress, effectiveStreak, completedCount } = useProgress();
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const totalPlayableCount = ORDERED_PLAYABLE_SLUGS.length;
  const hasPassword = user ? hasEmailPasswordIdentity(user) : false;

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    await signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-2xl items-center px-4 py-2 sm:px-6">
          <h1 className="inline-flex min-h-[44px] items-center text-base font-bold text-foreground sm:text-lg">
            {PROFILE_COPY.pageTitle}
          </h1>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-5 pb-8 sm:px-6">
        {loading ? (
          <div aria-busy="true" className="flex flex-col gap-4">
            <div className="h-52 animate-pulse rounded-2xl border border-border bg-card/70" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-24 animate-pulse rounded-2xl border border-border bg-card/70" />
              <div className="h-24 animate-pulse rounded-2xl border border-border bg-card/70" />
              <div className="h-24 animate-pulse rounded-2xl border border-border bg-card/70" />
            </div>
          </div>
        ) : !user ? (
          <ProfileGuestView
            xp={progress.xp}
            streak={effectiveStreak}
            completedCount={completedCount}
            totalPlayableCount={totalPlayableCount}
          />
        ) : (
          <>
            <ProfileIdentityCard
              displayName={displayName}
              avatarUrl={avatarUrl}
              email={user.email}
              createdAt={user.created_at}
              onEdit={() => setEditOpen(true)}
            />

            <ProfileStatsGrid
              xp={progress.xp}
              streak={effectiveStreak}
              completedCount={completedCount}
              totalPlayableCount={totalPlayableCount}
            />

            <section
              aria-label="تنظیمات"
              className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border"
            >
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 text-start text-sm font-medium text-foreground transition-colors hover:bg-muted/60 sm:px-5"
              >
                <span className="inline-flex items-center gap-3">
                  <Pencil
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-4 text-muted-foreground"
                  />
                  <span>{PROFILE_COPY.settings.editProfileRow}</span>
                </span>
                <ChevronLeft
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-4 text-muted-foreground"
                />
              </button>

              <button
                type="button"
                onClick={() => setPasswordOpen(true)}
                className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 text-start text-sm font-medium text-foreground transition-colors hover:bg-muted/60 sm:px-5"
              >
                <span className="inline-flex items-center gap-3">
                  <KeyRound
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-4 text-muted-foreground"
                  />
                  <span>
                    {hasPassword
                      ? PROFILE_COPY.settings.changePasswordRow
                      : PROFILE_COPY.settings.setPasswordRow}
                  </span>
                </span>
                <ChevronLeft
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-4 text-muted-foreground"
                />
              </button>

              <div className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-2 sm:px-5">
                <span className="inline-flex items-center gap-3 text-sm font-medium text-foreground">
                  <Sun
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-4 text-muted-foreground"
                  />
                  <span>{PROFILE_COPY.settings.appearanceRow}</span>
                </span>
                <ThemeSegmentedControl />
              </div>

              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="flex min-h-[54px] w-full items-center gap-3 px-4 text-start text-sm font-medium text-destructive transition-colors hover:bg-destructive-surface/50 disabled:opacity-50 sm:px-5"
              >
                <LogOut aria-hidden="true" strokeWidth={1.75} className="size-4" />
                <span>
                  {signingOut
                    ? PROFILE_COPY.settings.signOutLoading
                    : PROFILE_COPY.settings.signOutRow}
                </span>
              </button>
            </section>

            {editOpen ? (
              <EditProfileModal
                userId={user.id}
                initialName={displayName ?? ""}
                initialAvatarUrl={avatarUrl}
                onClose={() => setEditOpen(false)}
                onSaved={({ displayName: nextName, avatarUrl: nextAvatar, removed }) => {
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
          </>
        )}
      </main>
    </div>
  );
}
