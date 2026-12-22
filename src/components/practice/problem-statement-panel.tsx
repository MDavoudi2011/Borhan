import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { COMMUNITY_COPY } from "@/data/community";

export interface ProblemStatementPanelProps {
  statement: string;
  communityAskHref?: string;
}

export function ProblemStatementPanel({
  statement,
  communityAskHref,
}: ProblemStatementPanelProps) {
  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <LazyMathText
        text={statement}
        className="text-[13.5px] leading-[1.85] text-foreground sm:text-[0.9375rem] sm:leading-[1.9]"
      />

      {communityAskHref ? (
        <div className="border-t border-border/70 pt-3">
          <Link
            href={communityAskHref}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:underline focus-visible:outline-none"
          >
            <MessagesSquare
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-3.5 shrink-0"
            />
            <span>{COMMUNITY_COPY.contextualLink.askInCommunity}</span>
          </Link>
        </div>
      ) : null}
    </div>
  );
}
