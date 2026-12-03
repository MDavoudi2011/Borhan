import Link from "next/link";
import { BidiText } from "@/components/ui/bidi-text";
import { LANDING_FOOTER_COPY } from "@/data/landing";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-start justify-between gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center">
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

        <nav
          aria-label="لینک‌های پاورقی"
          className="flex flex-wrap items-center gap-1 sm:gap-2"
        >
          {LANDING_FOOTER_COPY.links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <BidiText text={item.label} />
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
