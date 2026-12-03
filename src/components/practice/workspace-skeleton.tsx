export function WorkspaceSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="در حال بارگذاری محیط تمرین"
      className="flex h-dvh flex-col overflow-hidden bg-background"
    >
      {/* Full-bleed header matching WorkspaceHeader */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-5">
        <div className="size-11 animate-pulse rounded-lg bg-muted" />
        <div className="flex items-center gap-2.5">
          <div className="h-11 w-11 animate-pulse rounded-lg bg-muted sm:w-24" />
          <div className="h-11 w-28 animate-pulse rounded-lg bg-primary/20" />
        </div>
      </div>

      {/* Mobile 2-tab bar skeleton */}
      <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-border bg-card p-1.5 lg:hidden">
        <div className="h-11 animate-pulse rounded-lg bg-muted" />
        <div className="h-11 animate-pulse rounded-lg bg-primary/15" />
      </div>

      {/* Full-bleed sharp split panes matching CodeWorkspace */}
      <div className="flex min-h-0 flex-1">
        {/* Right Problem Statement column (desktop) */}
        <div className="hidden w-[40%] shrink-0 flex-col gap-5 border-e border-border bg-background p-6 lg:flex">
          <div className="flex items-center gap-2">
            <div className="h-6 w-16 animate-pulse rounded-md bg-muted" />
            <div className="h-6 w-20 animate-pulse rounded-md bg-muted" />
          </div>
          <div className="h-8 w-3/4 animate-pulse rounded-md bg-muted" />
          <div className="flex flex-col gap-2.5 pt-1">
            <div className="h-4 w-24 animate-pulse rounded bg-muted/80" />
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-16 w-full animate-pulse rounded-xl border border-border bg-card" />
        </div>

        {/* Left Editor + Proof Status split column */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Top Editor skeleton */}
          <div className="flex min-h-0 flex-[60] flex-col bg-surface-code">
            <div className="flex h-9 shrink-0 items-center justify-between border-b border-border bg-card px-3">
              <div className="h-4 w-12 animate-pulse rounded bg-muted" />
              <div className="flex items-center gap-1">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="size-7 animate-pulse rounded-md bg-muted"
                  />
                ))}
              </div>
            </div>
            <div className="flex min-h-0 flex-1">
              <div className="w-10 shrink-0 border-e border-border/70 bg-card/50" />
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="h-4 w-4/5 animate-pulse rounded bg-muted/80" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-muted/70" />
              </div>
            </div>
          </div>

          {/* Sharp horizontal boundary */}
          <div className="h-px shrink-0 bg-border" />

          {/* Bottom Proof Status skeleton */}
          <div className="flex min-h-[200px] flex-[40] flex-col bg-card">
            <div className="flex h-9 shrink-0 items-center justify-between border-b border-border px-3.5">
              <div className="h-4 w-24 animate-pulse rounded bg-muted" />
              <div className="h-4 w-16 animate-pulse rounded bg-muted/80" />
            </div>
            <div className="p-3.5">
              <div className="h-24 w-full animate-pulse rounded-xl border border-border bg-surface-code" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
