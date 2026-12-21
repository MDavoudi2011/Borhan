export function LearnPageSkeleton() {
  return (
    <div aria-busy="true" className="bg-roadmap-canvas flex flex-1 flex-col">
      <div className="h-[57px] border-b border-border bg-card/95 lg:hidden" />
      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-start gap-8 px-4 pt-6 pb-24 sm:px-6 sm:pt-8 lg:grid-cols-[324px_minmax(0,1fr)] lg:px-8">
        <aside className="hidden lg:flex lg:flex-col lg:gap-4">
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <div className="h-4 w-32 animate-pulse rounded bg-muted/70" />
              <div className="h-4 w-12 animate-pulse rounded bg-muted/70" />
            </div>
            <div className="h-2.5 w-full animate-pulse rounded-full bg-muted/60" />
            <div className="grid grid-cols-2 gap-2.5">
              <div className="h-10 animate-pulse rounded-xl bg-muted/60" />
              <div className="h-10 animate-pulse rounded-xl bg-muted/60" />
            </div>
            <div className="h-11 w-full animate-pulse rounded-xl bg-muted/70" />
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
            <div className="h-4 w-28 animate-pulse rounded bg-muted/70" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/55" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/55" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/55" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/55" />
          </div>
        </aside>

        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div className="h-[138px] animate-pulse rounded-2xl border border-border bg-card p-5" />
          <div className="flex flex-col items-center gap-16 pt-4">
            <div className="size-16 animate-pulse rounded-full bg-muted/70 sm:size-[72px]" />
            <div className="size-16 -translate-x-12 animate-pulse rounded-full bg-muted/60 sm:size-[72px]" />
            <div className="size-16 -translate-x-6 animate-pulse rounded-full bg-muted/60 sm:size-[72px]" />
          </div>
        </div>
      </main>
    </div>
  );
}

export function PracticePageSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]"
    >
      <div className="hidden divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card lg:block">
        <div className="flex flex-col gap-2 p-3.5">
          <div className="h-3 w-20 animate-pulse rounded bg-muted/70" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/50" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
        </div>
        <div className="flex flex-col gap-2 p-3.5">
          <div className="h-3 w-16 animate-pulse rounded bg-muted/70" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/50" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
          <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="h-[168px] animate-pulse rounded-2xl border border-border bg-card p-5" />
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="h-5 w-28 animate-pulse rounded bg-muted/70" />
            <div className="h-4 w-14 animate-pulse rounded bg-muted/55" />
          </div>
          <div className="flex gap-2.5">
            <div className="h-11 flex-1 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-11 w-36 animate-pulse rounded-xl bg-muted/55 sm:w-44" />
            <div className="hidden h-11 w-28 animate-pulse rounded-xl bg-muted/70 lg:block" />
          </div>
          <div className="h-[52px] animate-pulse rounded-xl bg-muted/50 lg:hidden" />
          <div className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex min-h-[76px] items-center justify-between rounded-2xl border border-border bg-card ps-5 pe-4 py-3.5"
              >
                <div className="flex flex-1 flex-col gap-2.5">
                  <div className="h-4 w-3/5 animate-pulse rounded bg-muted/70" />
                  <div className="flex gap-2">
                    <div className="h-5 w-14 animate-pulse rounded-md bg-muted/55" />
                    <div className="h-5 w-12 animate-pulse rounded-md bg-muted/45" />
                  </div>
                </div>
                <div className="size-4 animate-pulse rounded bg-muted/50" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LeaderboardPageSkeleton({
  listOnly = false,
}: {
  listOnly?: boolean;
}) {
  const listContent = (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 items-end gap-2.5 pt-2 sm:gap-3">
        <div className="flex flex-col items-center gap-2.5">
          <div className="size-12 animate-pulse rounded-full bg-muted/65 sm:size-14" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-muted/60" />
          <div className="h-16 w-full animate-pulse rounded-t-2xl rounded-b-lg bg-muted/50 sm:h-[78px]" />
        </div>
        <div className="flex flex-col items-center gap-2.5">
          <div className="size-16 animate-pulse rounded-full bg-muted/70 sm:size-[72px]" />
          <div className="h-4 w-20 animate-pulse rounded bg-muted/65" />
          <div className="h-24 w-full animate-pulse rounded-t-2xl rounded-b-lg bg-muted/60 sm:h-[110px]" />
        </div>
        <div className="flex flex-col items-center gap-2.5">
          <div className="size-12 animate-pulse rounded-full bg-muted/65 sm:size-14" />
          <div className="h-3.5 w-16 animate-pulse rounded bg-muted/60" />
          <div className="h-12 w-full animate-pulse rounded-t-2xl rounded-b-lg bg-muted/45 sm:h-[58px]" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex h-[62px] items-center justify-between rounded-xl border border-border bg-card px-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-4 w-5 animate-pulse rounded bg-muted/55" />
              <div className="size-9 animate-pulse rounded-full bg-muted/65" />
              <div className="h-4 w-28 animate-pulse rounded bg-muted/65" />
            </div>
            <div className="h-6 w-14 animate-pulse rounded-lg bg-muted/55" />
          </div>
        ))}
      </div>
    </div>
  );

  if (listOnly) {
    return <div aria-busy="true">{listContent}</div>;
  }

  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-8 w-28 animate-pulse rounded-lg bg-muted/70" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[316px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div className="h-[168px] animate-pulse rounded-2xl border border-border bg-card p-5" />
          <div className="hidden flex-col gap-1 rounded-2xl border border-border bg-card p-2 lg:flex">
            <div className="h-11 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/45" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/45" />
          </div>
          <div className="hidden h-[126px] animate-pulse rounded-2xl border border-border bg-card lg:block" />
        </div>
        <div className="flex flex-col gap-4">
          <div className="h-[52px] animate-pulse rounded-xl bg-muted/55 lg:hidden" />
          {listContent}
        </div>
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6">
          <div className="size-20 animate-pulse rounded-full bg-muted/70" />
          <div className="h-5 w-32 animate-pulse rounded bg-muted/70" />
          <div className="h-3.5 w-40 animate-pulse rounded bg-muted/50" />
          <div className="h-9 w-28 animate-pulse rounded-xl bg-muted/60" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3"
            >
              <div className="size-5 animate-pulse rounded bg-muted/60" />
              <div className="h-5 w-12 animate-pulse rounded bg-muted/70" />
              <div className="h-3 w-16 animate-pulse rounded bg-muted/45" />
            </div>
          ))}
        </div>
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="flex h-[56px] items-center justify-between px-5"
          >
            <div className="flex items-center gap-3">
              <div className="size-9 animate-pulse rounded-xl bg-muted/60" />
              <div className="h-4 w-28 animate-pulse rounded bg-muted/65" />
            </div>
            <div className="size-4 animate-pulse rounded bg-muted/45" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CommunityFeedCardsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-20 animate-pulse rounded-full bg-muted/65" />
            <div className="h-4 w-14 animate-pulse rounded-full bg-muted/45" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-5 w-3/4 animate-pulse rounded bg-muted/70" />
            <div className="h-3.5 w-full animate-pulse rounded bg-muted/45" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted/45" />
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <div className="h-4 w-12 animate-pulse rounded bg-muted/45" />
            <div className="h-4 w-14 animate-pulse rounded bg-muted/45" />
          </div>
          <div className="flex items-center justify-between border-t border-border/60 pt-3">
            <div className="flex items-center gap-2">
              <div className="size-6 animate-pulse rounded-full bg-muted/65" />
              <div className="h-3.5 w-24 animate-pulse rounded bg-muted/60" />
            </div>
            <div className="flex items-center gap-3">
              <div className="h-5 w-9 animate-pulse rounded bg-muted/50" />
              <div className="h-5 w-9 animate-pulse rounded bg-muted/50" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CommunityPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-8 w-36 animate-pulse rounded-lg bg-muted/70" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <div className="hidden divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card lg:block">
          <div className="flex flex-col gap-2 p-3.5">
            <div className="h-3 w-16 animate-pulse rounded bg-muted/70" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/60" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
          </div>
          <div className="flex flex-col gap-2 p-3.5">
            <div className="h-3 w-16 animate-pulse rounded bg-muted/70" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/55" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
          </div>
          <div className="flex flex-wrap gap-1.5 p-3.5">
            <div className="h-6 w-14 animate-pulse rounded bg-muted/50" />
            <div className="h-6 w-16 animate-pulse rounded bg-muted/50" />
            <div className="h-6 w-12 animate-pulse rounded bg-muted/50" />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex gap-2.5">
              <div className="h-11 flex-1 animate-pulse rounded-lg bg-muted/60" />
              <div className="h-11 w-[132px] shrink-0 animate-pulse rounded-lg bg-muted/55 sm:w-40 lg:hidden" />
              <div className="hidden h-11 w-28 shrink-0 animate-pulse rounded-lg bg-muted/70 sm:block" />
            </div>
            <div className="h-[52px] animate-pulse rounded-xl border border-border bg-card lg:hidden" />
          </div>
          <CommunityFeedCardsSkeleton />
        </div>
      </div>
    </div>
  );
}

export function CommunityComposerSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-5 w-36 animate-pulse rounded bg-muted/60" />
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted/70" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="hidden h-[420px] animate-pulse rounded-2xl border border-border bg-card lg:block" />
        <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-col gap-3">
            <div className="h-4 w-20 animate-pulse rounded bg-muted/70" />
            <div className="grid grid-cols-3 gap-2">
              <div className="h-10 animate-pulse rounded-lg bg-muted/55" />
              <div className="h-10 animate-pulse rounded-lg bg-muted/45" />
              <div className="h-10 animate-pulse rounded-lg bg-muted/45" />
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="h-4 w-16 animate-pulse rounded bg-muted/70" />
            <div className="h-11 w-full animate-pulse rounded-xl bg-muted/50" />
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="h-4 w-24 animate-pulse rounded bg-muted/70" />
            <div className="h-44 w-full animate-pulse rounded-xl bg-muted/45" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CommunityDetailSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-5 w-40 animate-pulse rounded bg-muted/60" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[316px_minmax(0,1fr)]">
        <div className="hidden lg:flex lg:flex-col lg:gap-4">
          <div className="divide-y divide-border rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-3 p-4">
              <div className="size-10 animate-pulse rounded-full bg-muted/65" />
              <div className="flex flex-col gap-1.5">
                <div className="h-4 w-24 animate-pulse rounded bg-muted/70" />
                <div className="h-3 w-32 animate-pulse rounded bg-muted/50" />
              </div>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div className="h-6 w-20 animate-pulse rounded-full bg-muted/60" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-9 animate-pulse rounded-xl bg-muted/50" />
                <div className="h-9 animate-pulse rounded-xl bg-muted/50" />
              </div>
              <div className="h-10 animate-pulse rounded-xl bg-muted/60" />
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="h-3.5 w-24 animate-pulse rounded bg-muted/70" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/50" />
            <div className="h-11 animate-pulse rounded-xl bg-muted/45" />
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-7">
            <div className="h-7 w-3/4 animate-pulse rounded bg-muted/75" />
            <div className="flex flex-col gap-2">
              <div className="h-4 w-full animate-pulse rounded bg-muted/45" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-muted/45" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted/45" />
            </div>
            <div className="h-32 w-full animate-pulse rounded-xl bg-muted/55" />
            <div className="flex items-center justify-between border-t border-border/60 pt-4">
              <div className="h-8 w-16 animate-pulse rounded-lg bg-muted/55" />
              <div className="flex gap-2">
                <div className="size-9 animate-pulse rounded-xl bg-muted/45" />
                <div className="size-9 animate-pulse rounded-xl bg-muted/45" />
              </div>
            </div>
          </div>

          <div className="h-[180px] animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}

export function ProjectsCardsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex flex-col gap-2">
            <div className="h-5 w-3/5 animate-pulse rounded bg-muted/70" />
            <div className="h-3.5 w-full animate-pulse rounded bg-muted/45" />
            <div className="h-3.5 w-4/5 animate-pulse rounded bg-muted/45" />
          </div>
          <div className="flex gap-2">
            <div className="h-5 w-14 animate-pulse rounded bg-muted/50" />
            <div className="h-5 w-12 animate-pulse rounded bg-muted/45" />
          </div>
          <div className="flex items-center justify-between border-t border-border/60 pt-3">
            <div className="flex items-center gap-2">
              <div className="size-6 animate-pulse rounded-full bg-muted/60" />
              <div className="h-3.5 w-24 animate-pulse rounded bg-muted/55" />
            </div>
            <div className="flex gap-3">
              <div className="h-5 w-10 animate-pulse rounded bg-muted/50" />
              <div className="h-5 w-8 animate-pulse rounded bg-muted/45" />
              <div className="h-5 w-8 animate-pulse rounded bg-muted/45" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProjectsDirectorySkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-8 w-44 animate-pulse rounded-lg bg-muted/70" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <div className="hidden divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card lg:block">
          <div className="flex flex-col gap-2 p-3.5">
            <div className="h-3 w-16 animate-pulse rounded bg-muted/70" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/60" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
            <div className="h-9 animate-pulse rounded-lg bg-muted/45" />
          </div>
          <div className="flex flex-wrap gap-1.5 p-3.5">
            <div className="h-6 w-16 animate-pulse rounded bg-muted/50" />
            <div className="h-6 w-14 animate-pulse rounded bg-muted/50" />
            <div className="h-6 w-12 animate-pulse rounded bg-muted/50" />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex gap-2.5">
            <div className="h-11 flex-1 animate-pulse rounded-lg bg-muted/60" />
            <div className="h-11 w-[132px] shrink-0 animate-pulse rounded-lg bg-muted/55 sm:w-40 lg:hidden" />
            <div className="hidden h-11 w-28 shrink-0 animate-pulse rounded-lg bg-muted/70 sm:block" />
          </div>
          <ProjectsCardsSkeleton />
        </div>
      </div>
    </div>
  );
}

export function ProjectWorkspaceSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-1 flex-col">
      <div className="w-full border-b border-border bg-card/65">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-6 animate-pulse rounded-full bg-muted/65" />
              <div className="h-5 w-24 animate-pulse rounded bg-muted/55" />
              <div className="h-6 w-48 animate-pulse rounded-lg bg-muted/75" />
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-24 animate-pulse rounded-lg bg-muted/55" />
              <div className="h-9 w-24 animate-pulse rounded-lg bg-muted/55" />
              <div className="size-9 animate-pulse rounded-lg bg-muted/45" />
              <div className="size-9 animate-pulse rounded-lg bg-muted/45" />
            </div>
          </div>
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted/45" />
          <div className="flex gap-3 pt-1 pb-2">
            <div className="h-7 w-24 animate-pulse rounded bg-muted/65" />
            <div className="h-7 w-24 animate-pulse rounded bg-muted/45" />
            <div className="h-7 w-20 animate-pulse rounded bg-muted/45" />
            <div className="h-7 w-20 animate-pulse rounded bg-muted/45" />
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[248px_minmax(0,1fr)]">
          <div className="hidden h-[580px] animate-pulse rounded-2xl border border-border bg-card lg:block" />
          <div className="h-[580px] animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      </div>
    </div>
  );
}
