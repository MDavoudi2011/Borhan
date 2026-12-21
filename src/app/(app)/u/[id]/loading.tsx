export default function PublicProfileLoading() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[296px_minmax(0,1fr)]">
        <div className="h-[340px] animate-pulse rounded-2xl border border-border bg-card" />
        <div className="flex flex-col gap-4">
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
          <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
        </div>
      </div>
    </main>
  );
}

