import { Suspense } from "react";
import type { Metadata } from "next";
import { ApplicationsSection } from "@/components/landing/applications-section";
import { ClosingCtaSection } from "@/components/landing/closing-cta-section";
import {
  CurriculumPreviewFallback,
  CurriculumPreviewSection,
} from "@/components/landing/curriculum-preview-section";
import { HeroSection } from "@/components/landing/hero-section";
import { WhatIsLeanSection } from "@/components/landing/what-is-lean-section";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function LandingPage() {
  return (
    <main className="flex-1">
      <HeroSection />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <Separator />
      </div>

      <WhatIsLeanSection />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <Separator />
      </div>

      <ApplicationsSection />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <Separator />
      </div>

      <Suspense fallback={<CurriculumPreviewFallback />}>
        <CurriculumPreviewSection />
      </Suspense>

      <ClosingCtaSection />
    </main>
  );
}

