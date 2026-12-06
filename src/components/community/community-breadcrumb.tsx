import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  readonly label: string;
  readonly href?: string;
}

export interface CommunityBreadcrumbProps {
  items: readonly BreadcrumbItem[];
  className?: string;
}

export function CommunityBreadcrumb({
  items,
  className,
}: CommunityBreadcrumbProps) {
  return (
    <nav aria-label="مسیر صفحه" className={cn("min-w-0", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-[13px]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 ? (
                <ChevronLeft
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5 shrink-0 text-muted-foreground/70"
                />
              ) : null}

              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="inline-flex min-h-[32px] items-center rounded-md px-1 font-medium text-muted-foreground transition-colors hover:text-primary"
                >
                  <BidiText text={item.label} />
                </Link>
              ) : (
                <span className="inline-flex min-h-[32px] items-center px-1 font-semibold text-foreground">
                  <BidiText text={item.label} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

