import { Calendar, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROFILE_COPY } from "@/data/profile";
import { formatPersianJoinDate } from "@/lib/supabase/profile-actions";

export interface ProfileIdentityCardProps {
  displayName: string | null;
  avatarUrl: string | null;
  email: string | undefined;
  createdAt: string | undefined;
  onEdit: () => void;
}

export function ProfileIdentityCard({
  displayName,
  avatarUrl,
  email,
  createdAt,
  onEdit,
}: ProfileIdentityCardProps) {
  const name = displayName?.trim() || PROFILE_COPY.fallbackName;
  const joinDate = formatPersianJoinDate(createdAt);

  return (
    <section className="flex flex-col items-center gap-3.5 rounded-2xl border border-border bg-card px-5 py-6 text-center sm:py-7">
      <UserAvatar
        src={avatarUrl}
        name={name}
        size="xl"
        className="ring-2 ring-border"
      />

      <div className="flex max-w-full flex-col items-center gap-1">
        <h2 className="max-w-full truncate text-xl font-bold text-foreground">
          {name}
        </h2>

        {email ? (
          <p
            dir="ltr"
            className="max-w-full truncate font-mono text-xs text-muted-foreground"
          >
            {email}
          </p>
        ) : null}

        {joinDate ? (
          <p className="inline-flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
            <Calendar aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
            <span>
              {PROFILE_COPY.joinedPrefix} {joinDate}
            </span>
          </p>
        ) : null}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onEdit}
        className="mt-1 gap-1.5 px-4"
      >
        <Pencil aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
        <span>{PROFILE_COPY.editProfileButton}</span>
      </Button>
    </section>
  );
}
