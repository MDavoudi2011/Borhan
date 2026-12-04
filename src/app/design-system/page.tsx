import type { Metadata } from "next";
import { ColorPaletteSection } from "@/app/design-system/_components/color-palette-section";
import { ControlsSection } from "@/app/design-system/_components/controls-section";
import { FeedbackSection } from "@/app/design-system/_components/feedback-section";
import { ProofPrimitivesSection } from "@/app/design-system/_components/proof-primitives-section";
import { TypographySection } from "@/app/design-system/_components/typography-section";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { DESIGN_SYSTEM_HEADER } from "@/data/design-system";

export const metadata: Metadata = {
  title: "سامانهٔ طراحی | برهان",
  description:
    "راهنمای زندهٔ بصری، توکن‌های رنگ، تایپوگرافی فارسی و اجزای پایهٔ پلتفرم برهان.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 py-8 sm:gap-16 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <span className="text-xl font-bold tracking-tight text-primary sm:text-2xl">
              {DESIGN_SYSTEM_HEADER.brandFa}
            </span>
            <span
              dir="ltr"
              className="font-mono text-xs text-muted-foreground"
            >
              {DESIGN_SYSTEM_HEADER.brandLtr}
            </span>
          </div>
          <ThemeToggle />
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="text-[1.75rem] leading-[1.35] font-bold text-foreground sm:text-4xl">
            {DESIGN_SYSTEM_HEADER.titleFa}
          </h1>
          <p className="max-w-[65ch] text-[0.9375rem] leading-[1.85] text-muted-foreground sm:text-base">
            {DESIGN_SYSTEM_HEADER.subtitleFa}
          </p>
        </div>
      </header>

      <Separator />
      <ColorPaletteSection />

      <Separator />
      <TypographySection />

      <Separator />
      <ControlsSection />

      <Separator />
      <FeedbackSection />

      <Separator />
      <ProofPrimitivesSection />
    </main>
  );
}
