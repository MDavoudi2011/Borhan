import Link from "next/link";
import { BorhanLogo } from "@/components/ui/borhan-logo";
import { cn } from "@/lib/utils";

export interface HeaderShellProps {
  brandHref: string;
  brandLabel?: string;
  center?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function HeaderShell({
  brandHref,
  brandLabel = "برهان",
  center,
  actions,
  className,
}: HeaderShellProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm",
        className
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link
          href={brandHref}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 text-xl font-bold tracking-tight text-foreground transition-colors hover:text-primary"
        >
          <BorhanLogo className="size-7 text-primary" />
          <span>{brandLabel}</span>
        </Link>

        {center}

        {actions}
      </div>
    </header>
  );
}

