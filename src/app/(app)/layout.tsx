import { AppBottomNav } from "@/components/layout/app-bottom-nav";
import { OnboardingGuard } from "@/components/onboarding/onboarding-guard";

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background pb-[calc(4.75rem+env(safe-area-inset-bottom))]">
      <OnboardingGuard />
      {children}
      <AppBottomNav />
    </div>
  );
}

