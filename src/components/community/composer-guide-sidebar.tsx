import { BookOpenCheck, Check, Code2, Sigma, Sparkles } from "lucide-react";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { InlineCode } from "@/components/ui/proof-block";
import { COMMUNITY_COPY } from "@/data/community";

const WRITING_TIPS = [
  "عنوان را دقیق و کوتاه بنویسید؛ مثلاً نام تاکتیک یا خطای رخ‌داده را ذکر کنید.",
  "توضیح دهید تا چه گامی پیش رفته‌اید و دقیقاً در کدام مرحله متوقف شده‌اید.",
  "در صورت وجود خطا، کد را با sorry در ویرایشگر پیوست کنید تا وضعیت هدف نمایش داده شود.",
] as const;

const LATEX_SYMBOLS = [
  { syntax: "\\to", formula: "$\\to$" },
  { syntax: "\\neg", formula: "$\\neg$" },
  { syntax: "\\forall", formula: "$\\forall$" },
  { syntax: "\\exists", formula: "$\\exists$" },
  { syntax: "\\land", formula: "$\\land$" },
  { syntax: "\\lor", formula: "$\\lor$" },
] as const;

export function ComposerGuideContent() {
  return (
    <div className="divide-y divide-border/70">
      <div className="flex flex-col gap-2 pb-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Sparkles aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-primary" />
          <span>نکات پرسش مؤثر</span>
        </div>
        <ul className="flex flex-col gap-1.5 text-xs leading-[1.8] text-muted-foreground">
          {WRITING_TIPS.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <Check
                aria-hidden="true"
                strokeWidth={2.2}
                className="mt-1 size-3 shrink-0 text-success"
              />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2.5 py-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Sigma aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-primary" />
          <span>فرمول‌های ریاضی (LaTeX)</span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3 py-2 text-xs">
            <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
              {COMMUNITY_COPY.composer.guideMathSyntax}
            </code>
            <LazyMathText
              text={COMMUNITY_COPY.composer.guideMathPreview}
              className="text-sm font-medium text-foreground"
            />
          </div>

          <div className="flex flex-col gap-1.5 rounded-xl bg-secondary/55 px-3 py-2 text-xs">
            <code dir="ltr" className="overflow-x-auto font-mono text-[11px] text-muted-foreground">
              $$\forall n : \mathbb{"{N}"},\; n + 0 = n$$
            </code>
            <div className="flex justify-center pt-0.5">
              <LazyMathText
                text="$\forall n : \mathbb{N},\; n + 0 = n$"
                className="text-xs font-medium text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            {LATEX_SYMBOLS.map((sym) => (
              <div
                key={sym.syntax}
                className="flex items-center justify-between rounded-lg bg-secondary/40 px-2 py-1 text-[11px]"
              >
                <code dir="ltr" className="font-mono text-[10px] text-muted-foreground">
                  {sym.syntax}
                </code>
                <LazyMathText text={sym.formula} className="text-xs text-foreground" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 py-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Code2 aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-primary" />
          <span>قالب‌بندی متن</span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3 py-2 text-xs">
          <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
            {COMMUNITY_COPY.composer.guideCodeSyntax}
          </code>
          <InlineCode>{COMMUNITY_COPY.composer.guideCodePreview}</InlineCode>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3 py-2 text-xs">
          <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
            {COMMUNITY_COPY.composer.guideBoldSyntax}
          </code>
          <strong className="text-xs font-bold text-foreground">
            {COMMUNITY_COPY.composer.guideBoldPreview}
          </strong>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pt-4">
        <p className="text-xs font-bold text-foreground">
          {COMMUNITY_COPY.composer.guideLeanTitle}
        </p>
        <p className="text-xs leading-[1.85] text-muted-foreground">
          {COMMUNITY_COPY.composer.guideLeanBody}
        </p>
      </div>
    </div>
  );
}

export function ComposerGuideSidebar() {
  return (
    <aside
      aria-label={COMMUNITY_COPY.composer.guideTitle}
      className="hidden lg:sticky lg:top-[84px] lg:block"
    >
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-border/70 pb-3">
          <BookOpenCheck
            aria-hidden="true"
            strokeWidth={1.9}
            className="size-4 text-primary"
          />
          <h2 className="text-sm font-bold text-foreground">
            {COMMUNITY_COPY.composer.guideTitle}
          </h2>
        </div>

        <ComposerGuideContent />
      </section>
    </aside>
  );
}

