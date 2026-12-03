import Link from "next/link";
import { Sun } from "lucide-react";
import { ProfileStatsGrid } from "@/components/profile/profile-stats-grid";
import { ThemeSegmentedControl } from "@/components/profile/theme-segmented-control";
import { Button } from "@/components/ui/button";
import { PROFILE_COPY } from "@/data/profile";

export interface ProfileGuestViewProps {
  xp: number;
  streak: number;
  completedCount: number;
  totalPlayableCount: number;
}

export function ProfileGuestView({
  xp,
  streak,
  completedCount,
  totalPlayableCount,
}: ProfileGuestViewProps) {
  return (
    <div className="flex flex-col gap-5">
      <ProfileStatsGrid
        xp={xp}
        streak={streak}
        completedCount={completedCount}
        totalPlayableCount={totalPlayableCount}
      />

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-base font-bold text-foreground sm:text-lg">
            {PROFILE_COPY.guest.title}
          </h2>
          <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
            {PROFILE_COPY.guest.description}
          </p>
        </div>

        <Button
          render={<Link href="/login" />}
          nativeButton={false}
          className="w-full sm:w-fit sm:px-6"
        >
          {PROFILE_COPY.guest.cta}
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 sm:px-5">
        <span className="inline-flex items-center gap-2.5 text-sm font-medium text-foreground">
          <Sun
            aria-hidden="true"
            strokeWidth={1.75}
            className="size-4 text-muted-foreground"
          />
          <span>{PROFILE_COPY.settings.appearanceRow}</span>
        </span>
        <ThemeSegmentedControl />
      </div>
    </div>
  );
}
