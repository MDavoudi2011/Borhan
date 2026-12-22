export function WorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex h-dvh flex-col overflow-hidden bg-background"
    >
      <span className="sr-only">در حال بارگذاری محیط تمرین</span>
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4">
        <div className="h-5 w-44 animate-pulse rounded-lg bg-muted/60" />
        <div className="size-9 animate-pulse rounded-lg bg-muted/60" />
      </div>

      <div className="border-b border-border bg-card px-3 py-2 lg:hidden">
        <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex flex-1 flex-col gap-4 border-border p-5 sm:p-6 lg:w-1/2 lg:flex-none lg:border-e">
          <div className="h-24 animate-pulse rounded-2xl bg-muted/60" />
          <div className="h-16 animate-pulse rounded-2xl bg-muted/60" />
        </div>

        <div className="hidden min-h-0 min-w-0 flex-1 flex-col lg:flex">
          <div className="flex flex-1 flex-col border-b border-border bg-surface-code p-4">
            <div className="h-full animate-pulse rounded-xl bg-muted/40" />
          </div>
          <div className="flex flex-1 flex-col bg-card p-4">
            <div className="h-28 animate-pulse rounded-xl bg-muted/60" />
          </div>
        </div>
      </div>
    </div>
  );
}
