export function LearnPageSkeleton() {
  return (
    <div aria-busy="true" className="bg-roadmap-canvas flex flex-1 flex-col">
      <div className="h-[57px] border-b border-border bg-card/95" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-6 pb-24 sm:px-6 sm:pt-8">
        <div className="h-[138px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="flex flex-col items-center gap-16 pt-4">
          <div className="size-16 animate-pulse rounded-full bg-muted/60 sm:size-[72px]" />
          <div className="size-16 -translate-x-12 animate-pulse rounded-full bg-muted/60 sm:size-[72px]" />
          <div className="size-16 -translate-x-6 animate-pulse rounded-full bg-muted/60 sm:size-[72px]" />
        </div>
      </main>
    </div>
  );
}

export function PracticePageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <div className="h-[172px] animate-pulse rounded-2xl bg-muted/60" />
      <div className="flex flex-col gap-3">
        <div className="h-11 animate-pulse rounded-xl bg-muted/60" />
        <div className="h-[76px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="h-[76px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="h-[76px] animate-pulse rounded-2xl bg-muted/60" />
      </div>
    </div>
  );
}

export function LeaderboardPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-[136px] animate-pulse rounded-2xl bg-muted/60" />
      <div className="flex flex-col gap-2">
        <div className="h-[62px] animate-pulse rounded-xl bg-muted/60" />
        <div className="h-[62px] animate-pulse rounded-xl bg-muted/60" />
        <div className="h-[62px] animate-pulse rounded-xl bg-muted/60" />
        <div className="h-[62px] animate-pulse rounded-xl bg-muted/60" />
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-[176px] animate-pulse rounded-2xl bg-muted/60" />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div className="h-[96px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="h-[96px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="h-[96px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="h-[96px] animate-pulse rounded-2xl bg-muted/60" />
      </div>
      <div className="h-[228px] animate-pulse rounded-2xl bg-muted/60" />
    </div>
  );
}

export function CommunityFeedCardsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <div className="h-[136px] animate-pulse rounded-2xl bg-muted/60" />
      <div className="h-[136px] animate-pulse rounded-2xl bg-muted/60" />
      <div className="h-[136px] animate-pulse rounded-2xl bg-muted/60" />
    </div>
  );
}

export function CommunityPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="h-8 w-36 animate-pulse rounded-xl bg-muted/60" />
        <div className="h-11 w-28 animate-pulse rounded-xl bg-muted/60" />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_272px]">
        <div className="flex flex-col gap-4">
          <div className="flex gap-2.5">
            <div className="h-11 flex-1 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-11 w-32 animate-pulse rounded-xl bg-muted/60 sm:w-44" />
          </div>
          <CommunityFeedCardsSkeleton />
        </div>
        <div className="hidden lg:flex lg:flex-col lg:gap-4">
          <div className="h-[196px] animate-pulse rounded-2xl bg-muted/60" />
          <div className="h-[132px] animate-pulse rounded-2xl bg-muted/60" />
          <div className="h-[172px] animate-pulse rounded-2xl bg-muted/60" />
        </div>
      </div>
    </div>
  );
}

export function CommunityComposerSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="h-8 w-36 animate-pulse rounded-xl bg-muted/60" />
        <div className="h-10 w-32 animate-pulse rounded-xl bg-muted/60" />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_288px]">
        <div className="h-[480px] animate-pulse rounded-2xl bg-muted/60" />
        <div className="hidden h-[250px] animate-pulse rounded-2xl bg-muted/60 lg:block" />
      </div>
    </div>
  );
}

export function CommunityDetailSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <div className="h-10 w-32 animate-pulse rounded-xl bg-muted/60" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex flex-col gap-5">
          <div className="h-[290px] animate-pulse rounded-2xl bg-muted/60" />
          <div className="h-[190px] animate-pulse rounded-2xl bg-muted/60" />
          <div className="h-[220px] animate-pulse rounded-2xl bg-muted/60" />
        </div>
        <div className="hidden lg:flex lg:flex-col lg:gap-4">
          <div className="h-[168px] animate-pulse rounded-2xl bg-muted/60" />
          <div className="h-[120px] animate-pulse rounded-2xl bg-muted/60" />
        </div>
      </div>
    </div>
  );
}

