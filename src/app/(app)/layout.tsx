import { AppBottomNav } from "@/components/layout/app-bottom-nav";

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background pb-[calc(4.75rem+env(safe-area-inset-bottom))]">
      {children}
      <AppBottomNav />
    </div>
  );
}

