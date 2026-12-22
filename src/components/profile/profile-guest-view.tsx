import Link from "next/link";
import { ChevronLeft, MessagesSquare, Sun } from "lucide-react";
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
    <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[84px]">
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-base font-bold text-foreground sm:text-lg">
              {PROFILE_COPY.guest.title}
            </h1>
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

        <ProfileStatsGrid
          layout="2x2"
          xp={xp}
          streak={streak}
          completedCount={completedCount}
          totalPlayableCount={totalPlayableCount}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          <Link
            href="/community"
            className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/50 sm:px-5"
          >
            <span className="inline-flex items-center gap-2.5">
              <MessagesSquare
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 text-primary"
              />
              <span>{PROFILE_COPY.settings.communityRow}</span>
            </span>
            <ChevronLeft
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 text-muted-foreground"
            />
          </Link>

          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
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
      </div>
    </div>
  );
}
