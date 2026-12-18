import Link from "next/link";
import { BorhanLogo } from "@/components/ui/borhan-logo";
import { LANDING_FOOTER_COPY } from "@/data/landing";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-2.5 px-4 py-6 text-center sm:flex-row sm:gap-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={LANDING_FOOTER_COPY.brandName}
          className="inline-flex items-center text-primary transition-colors hover:text-primary-hover"
        >
          <BorhanLogo className="size-6" />
        </Link>

        <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {LANDING_FOOTER_COPY.copyrightPrefix}{" "}
          <strong className="font-bold text-primary">
            {LANDING_FOOTER_COPY.authorName}
          </strong>{" "}
          {LANDING_FOOTER_COPY.copyrightMiddle}{" "}
          <Link
            href="/"
            className="font-bold text-primary transition-colors hover:text-primary-hover"
          >
            {LANDING_FOOTER_COPY.brandName}
          </Link>{" "}
          {LANDING_FOOTER_COPY.copyrightSuffix}
        </p>
      </div>
    </footer>
  );
}
