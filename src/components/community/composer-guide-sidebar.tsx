import { BookOpenCheck, Code2, Sigma } from "lucide-react";
import { MathText } from "@/components/ui/math-text";
import { InlineCode } from "@/components/ui/proof-block";
import { COMMUNITY_COPY } from "@/data/community";

export function ComposerGuideSidebar() {
  return (
    <aside
      aria-label={COMMUNITY_COPY.composer.guideTitle}
      className="hidden lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4"
    >
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <BookOpenCheck
            aria-hidden="true"
            strokeWidth={1.9}
            className="size-4 text-primary"
          />
          <h2 className="text-sm font-bold text-foreground">
            {COMMUNITY_COPY.composer.guideTitle}
          </h2>
        </div>

        <div className="flex flex-col gap-4 divide-y divide-border/70">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Sigma aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-primary" />
              <span>{COMMUNITY_COPY.composer.guideMathTitle}</span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3 py-2 text-xs">
              <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                {COMMUNITY_COPY.composer.guideMathSyntax}
              </code>
              <MathText
                text={COMMUNITY_COPY.composer.guideMathPreview}
                className="text-sm font-medium text-foreground"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Code2 aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-primary" />
              <span>{COMMUNITY_COPY.composer.guideCodeTitle}</span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3 py-2 text-xs">
              <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                {COMMUNITY_COPY.composer.guideCodeSyntax}
              </code>
              <InlineCode>{COMMUNITY_COPY.composer.guideCodePreview}</InlineCode>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 pt-3.5">
            <p className="text-xs font-semibold text-foreground">
              {COMMUNITY_COPY.composer.guideLeanTitle}
            </p>
            <p className="text-xs leading-[1.85] text-muted-foreground">
              {COMMUNITY_COPY.composer.guideLeanBody}
            </p>
          </div>
        </div>
      </section>
    </aside>
  );
}
