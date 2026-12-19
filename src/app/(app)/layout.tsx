import { Suspense } from "react";
import { AppBottomNav } from "@/components/layout/app-bottom-nav";
import { AppTopNav } from "@/components/layout/app-top-nav";
import { OnboardingGuard } from "@/components/onboarding/onboarding-guard";

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0">
      <OnboardingGuard />
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="hidden h-[65px] border-b border-border bg-card/95 lg:block"
          />
        }
      >
        <AppTopNav />
      </Suspense>
      {children}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="fixed inset-x-0 bottom-0 z-40 h-[59px] border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] lg:hidden"
          />
        }
      >
        <AppBottomNav />
      </Suspense>
    </div>
  );
}
